import { skipToken } from "@reduxjs/toolkit/query";
import type { JSX } from "react";
import { useGetProfileQuery } from "../app/api.ts";
import { useSession } from "../features/auth/useSession.ts";
import { MyProfileActions } from "../features/profiles/ProfileActions.tsx";
import { ProfileScreen } from "../features/profiles/ProfileScreen.tsx";
import {
  ProfileLoadError,
  ProfileLoading,
} from "../features/profiles/ProfileStates.tsx";

export default function MyProfilePage(): JSX.Element | null {
  const session = useSession();
  const username = session.state === "signedIn" ? session.user.username : null;
  const { data, isLoading, isFetching, refetch } = useGetProfileQuery(
    username ?? skipToken,
  );

  if (username === null) {
    return null;
  }

  if (isLoading) {
    return <ProfileLoading />;
  }

  if (data === undefined) {
    return (
      <ProfileLoadError
        isRetrying={isFetching}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  return (
    <ProfileScreen
      profile={data.profile}
      followerCount={data.profile.followerCount}
      isMine
      actions={<MyProfileActions />}
    />
  );
}
