import { applyAppHeaders } from "../lib/authHeaders.ts";
import { isNativeApp } from "../lib/platform.ts";
import {
  clearSessionToken,
  getSessionToken,
  saveSessionToken,
} from "../lib/sessionToken.ts";

import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import {
  parseAuthUser,
  parsePublicUser,
} from "../features/auth/isAuthResponse.ts";
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  RegistrationInfo,
  SessionResponse,
} from "../types/auth.ts";
import type {
  CircleList,
  CircleResponse,
  PublicCircle,
  setMembershipArgs,
} from "../types/circle.ts";
import type { CircleEvent, HomeEvents } from "../types/event.ts";
import { CIRCLE_POSTS_PAGE_SIZE, type PostPage } from "../types/post.ts";
import {
  FOLLOW_PAGE_SIZE,
  type FollowListArgs,
  type FollowListPage,
  type ProfileResponse,
  type ProfileUpdate,
  type ProfileView,
  type SetFollowArgs,
  type UpdateProfileResponse,
} from "../types/profile.ts";

const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api/v1";
const REQUEST_TIMEOUT_MS = 15_000;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
  timeout: REQUEST_TIMEOUT_MS,
  prepareHeaders: (headers) =>
    applyAppHeaders(headers, isNativeApp(), getSessionToken()),
});

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, queryApi, extraOptions) => {
  const result = await rawBaseQuery(args, queryApi, extraOptions);
  if (result.error !== undefined && result.error.status === 401) {
    await clearSessionToken();
    void queryApi.dispatch(
      api.util.upsertQueryData("getSession", undefined, { user: null }),
    );
  }
  return result;
};

async function rememberSession(
  response: AuthResponse,
): Promise<SessionResponse> {
  if (typeof response.token === "string") {
    await saveSessionToken(response.token);
  }
  return { user: parsePublicUser(response.user) };
}

interface SetGoingArgs {
  id: string;
  going: boolean;
}

interface SetGoingResponse {
  event: CircleEvent;
}

function userPath(username: string): string {
  return `/users/${encodeURIComponent(username)}`;
}

function followListTag(username: string, side: FollowListArgs["side"]) {
  return { type: "FollowList" as const, id: `${username}:${side}` };
}

function applyFollow(profile: ProfileView, follow: boolean): boolean {
  if (profile.isFollowing === follow) {
    return false;
  }
  profile.isFollowing = follow;
  profile.followerCount = Math.max(
    0,
    profile.followerCount + (follow ? 1 : -1),
  );
  return true;
}

function applyFollowingCount(count: number, follow: boolean): number {
  return Math.max(0, count + (follow ? 1 : -1));
}

function applyMembership(circle: PublicCircle, join: boolean): void {
  if (circle.isMember === join) {
    return;
  }
  circle.isMember = join;
  circle.memberCount = Math.max(0, circle.memberCount + (join ? 1 : -1));
}

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  refetchOnReconnect: true,
  tagTypes: ["HomeEvents", "Circles", "CirclePosts", "Profile", "FollowList"],
  endpoints: (build) => ({
    getSession: build.query<SessionResponse, void>({
      async queryFn(_arg, _queryApi, _extraOptions, fetchWithBase) {
        const result = await fetchWithBase("/auth/me");
        if (result.error !== undefined) {
          if (result.error.status === 401) {
            return { data: { user: null } };
          }
          return { error: result.error };
        }
        const user = parseAuthUser(result.data);
        if (user === null) {
          return {
            error: {
              status: "CUSTOM_ERROR",
              error: "The session response was not in the expected shape.",
            },
          };
        }
        return { data: { user } };
      },
    }),
    getRegistrationInfo: build.query<RegistrationInfo, void>({
      query: () => "/auth/registration",
    }),
    register: build.mutation<AuthResponse, RegisterRequest>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      invalidatesTags: [
        "Circles",
        "CirclePosts",
        "HomeEvents",
        "Profile",
        "FollowList",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const session = await rememberSession(data);
          void dispatch(
            api.util.upsertQueryData("getSession", undefined, session),
          );
        } catch {
          return;
        }
      },
    }),
    login: build.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      invalidatesTags: [
        "Circles",
        "CirclePosts",
        "HomeEvents",
        "Profile",
        "FollowList",
      ],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const session = await rememberSession(data);
          void dispatch(
            api.util.upsertQueryData("getSession", undefined, session),
          );
        } catch {
          return;
        }
      },
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        let serverConfirmed = true;
        try {
          await queryFulfilled;
        } catch {
          serverConfirmed = false;
        }
        if (!serverConfirmed && !isNativeApp()) {
          return;
        }
        await clearSessionToken();
        dispatch(api.util.resetApiState());
        void dispatch(
          api.util.upsertQueryData("getSession", undefined, { user: null }),
        );
      },
    }),

    getHomeEvents: build.query<HomeEvents, void>({
      query: () => "/events/home",
      providesTags: ["HomeEvents"],
    }),
    setGoing: build.mutation<SetGoingResponse, SetGoingArgs>({
      query: ({ id, going }) => ({
        url: `/events/${encodeURIComponent(id)}/going`,
        method: going ? "POST" : "DELETE",
      }),
      async onQueryStarted({ id, going }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          api.util.updateQueryData("getHomeEvents", undefined, (draft) => {
            for (const group of [draft.live, draft.today, draft.thisWeek]) {
              for (const event of group) {
                if (event.id === id && event.isGoing !== going) {
                  event.isGoing = going;
                  event.goingCount += going ? 1 : -1;
                }
              }
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
    getCircles: build.query<CircleList, void>({
      query: () => "/circles",
      providesTags: ["Circles"],
    }),
    getCircle: build.query<CircleResponse, string>({
      query: (slug) => `/circles/${encodeURIComponent(slug)}`,
      providesTags: ["Circles"],
    }),
    setMembership: build.mutation<CircleResponse, setMembershipArgs>({
      query: ({ slug, join }) => ({
        url: `/circles/${encodeURIComponent(slug)}/join`,
        method: join ? "POST" : "DELETE",
      }),
      async onQueryStarted({ slug, join }, { dispatch, queryFulfilled }) {
        const listPatch = dispatch(
          api.util.updateQueryData("getCircles", undefined, (draft) => {
            for (const circle of draft.items) {
              if (circle.slug === slug) {
                applyMembership(circle, join);
              }
            }
          }),
        );
        const circlePatch = dispatch(
          api.util.updateQueryData("getCircle", slug, (draft) => {
            applyMembership(draft.circle, join);
          }),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            api.util.updateQueryData("getCircles", undefined, (draft) => {
              const index = draft.items.findIndex(
                (circle) => circle.slug === slug,
              );
              if (index !== -1) {
                draft.items[index] = data.circle;
              }
            }),
          );
          dispatch(
            api.util.updateQueryData("getCircle", slug, (draft) => {
              draft.circle = data.circle;
            }),
          );
        } catch {
          listPatch.undo();
          circlePatch.undo();
        }
      },
    }),
    getCirclePosts: build.infiniteQuery<PostPage, string, string | null>({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => {
        const params = new URLSearchParams({
          limit: String(CIRCLE_POSTS_PAGE_SIZE),
        });
        if (pageParam !== null) {
          params.set("cursor", pageParam);
        }
        return `/circles/${encodeURIComponent(queryArg)}/posts?${params.toString()}`;
      },
      providesTags: (_result, _error, slug) => [
        { type: "CirclePosts", id: slug },
      ],
    }),
    getProfile: build.query<ProfileResponse, string>({
      query: (username) => userPath(username),
      providesTags: (_result, _error, username) => [
        { type: "Profile", id: username },
      ],
    }),
    updateMyProfile: build.mutation<UpdateProfileResponse, ProfileUpdate>({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const result = await queryFulfilled.catch(() => null);
        if (result === null) {
          return;
        }
        const saved = parsePublicUser(result.data.user);
        if (saved === null) {
          return;
        }
        dispatch(
          api.util.updateQueryData("getSession", undefined, (draft) => {
            draft.user = saved;
          }),
        );
        dispatch(
          api.util.updateQueryData("getProfile", saved.username, (draft) => {
            draft.profile.displayName = saved.displayName;
            draft.profile.bio = saved.bio;
            draft.profile.status = saved.status;
          }),
        );
      },
    }),
    setFollow: build.mutation<ProfileResponse, SetFollowArgs>({
      query: ({ username, follow }) => ({
        url: `${userPath(username)}/follow`,
        method: follow ? "POST" : "DELETE",
      }),
      async onQueryStarted({ username, follow }, lifecycle) {
        const { dispatch, queryFulfilled } = lifecycle;
        const session = api.endpoints.getSession.select()(lifecycle.getState());
        const myUsername = session.data?.user?.username ?? null;
        let flipped = false;
        const profilePatch = dispatch(
          api.util.updateQueryData("getProfile", username, (draft) => {
            flipped = applyFollow(draft.profile, follow);
          }),
        );
        const sessionPatch = dispatch(
          api.util.updateQueryData("getSession", undefined, (draft) => {
            if (flipped && draft.user !== null) {
              draft.user.followingCount = applyFollowingCount(
                draft.user.followingCount,
                follow,
              );
            }
          }),
        );
        const myProfilePatch =
          myUsername === null
            ? null
            : dispatch(
                api.util.updateQueryData("getProfile", myUsername, (draft) => {
                  if (flipped) {
                    draft.profile.followingCount = applyFollowingCount(
                      draft.profile.followingCount,
                      follow,
                    );
                  }
                }),
              );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            api.util.updateQueryData("getProfile", username, (draft) => {
              draft.profile = data.profile;
            }),
          );
          const staleLists = [followListTag(username, "followers")];
          if (myUsername !== null) {
            staleLists.push(followListTag(myUsername, "following"));
          }
          dispatch(api.util.invalidateTags(staleLists));
        } catch {
          profilePatch.undo();
          sessionPatch.undo();
          myProfilePatch?.undo();
        }
      },
    }),
    getFollowList: build.infiniteQuery<
      FollowListPage,
      FollowListArgs,
      string | null
    >({
      infiniteQueryOptions: {
        initialPageParam: null,
        getNextPageParam: (lastPage) => lastPage.nextCursor,
      },
      query: ({ queryArg, pageParam }) => {
        const params = new URLSearchParams({ limit: String(FOLLOW_PAGE_SIZE) });
        if (pageParam !== null) {
          params.set("cursor", pageParam);
        }
        return `${userPath(queryArg.username)}/${queryArg.side}?${params.toString()}`;
      },
      providesTags: (_result, _error, { username, side }) => [
        followListTag(username, side),
      ],
    }),
  }),
});

export const {
  useGetSessionQuery,
  useGetRegistrationInfoQuery,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetHomeEventsQuery,
  useSetGoingMutation,
  useGetCirclesQuery,
  useGetCircleQuery,
  useSetMembershipMutation,
  useGetCirclePostsInfiniteQuery,
  useGetProfileQuery,
  useUpdateMyProfileMutation,
  useSetFollowMutation,
  useGetFollowListInfiniteQuery,
} = api;
