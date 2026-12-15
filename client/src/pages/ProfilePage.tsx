import { skipToken } from "@reduxjs/toolkit/query";
import type { JSX } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { useGetProfileQuery } from "../app/api.ts";
import { ROUTES } from "../app/routes.ts";
import { useSession } from "../features/auth/useSession.ts";
import { OtherProfileActions } from "../features/profiles/ProfileActions.tsx";
import { normalizeUsername } from "../features/profiles/profileFormat.ts";
import { ProfileScreen } from "../features/profiles/ProfileScreen.tsx";
import {
  BannerBackButton,
  ProfileLoadError,
  ProfileLoading,
  ProfileNotFound,
} from "../features/profiles/ProfileStates.tsx";
import { useFollowToggle } from "../features/profiles/useFollowToggle.ts";
import type { ProfileView } from "../types/profile.ts";

function isMissingProfile(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  if (!("status" in error)) {
    return false;
  }
  return error.status === 404 || error.status === 400;
}

interface OtherProfileProps {
  profile: ProfileView;
  onBack: () => void;
}

function OtherProfile({ profile, onBack }: OtherProfileProps): JSX.Element {
  const follow = useFollowToggle(profile);

  return (
    <ProfileScreen
      profile={profile}
      followerCount={follow.followerCount}
      isMine={false}
      topLeft={<BannerBackButton onBack={onBack} />}
      actions={
        <OtherProfileActions
          isFollowing={follow.isFollowing}
          error={follow.error}
          onToggleFollow={follow.toggle}
        />
      }
    />
  );
}

export default function ProfilePage(): JSX.Element {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const session = useSession();
  const username =
    params.username === undefined ? null : normalizeUsername(params.username);
  const myUsername =
    session.state === "signedIn" ? session.user.username : null;
  const isMine = username !== null && username === myUsername;
  const { data, error, isLoading, isFetching, refetch } = useGetProfileQuery(
    username === null || isMine ? skipToken : username,
  );
  function goBack(): void {
    if (location.key === "default") {
      void navigate(ROUTES.home);
      return;
    }
    void navigate(-1);
  }
  if (isMine) {
    return <Navigate to={ROUTES.profile} replace />;
  }
  if (username === null || isMissingProfile(error)) {
    return <ProfileNotFound onBack={goBack} />;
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
    <OtherProfile
      key={data.profile.username}
      profile={data.profile}
      onBack={goBack}
    />
  );
}
