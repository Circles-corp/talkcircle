import { skipToken } from "@reduxjs/toolkit/query";
import { useCallback, useState, type JSX } from "react";
import { useGetCirclesQuery, useGetProfileQuery } from "../app/api.ts";
import { Toast } from "../components/Toast.tsx";
import { useSession } from "../features/auth/useSession.ts";
import {
  EditProfileSheet,
  type EditStart,
} from "../features/profiles/EditProfileSheet.tsx";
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
  const circles = useGetCirclesQuery(username === null ? skipToken : undefined);
  const joinedCircles =
    circles.data === undefined
      ? undefined
      : circles.data.items.filter((circle) => circle.isMember);
  const [editing, setEditing] = useState<EditStart | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const closeEditor = useCallback(() => {
    setEditing(null);
  }, []);
  const showSaved = useCallback(() => {
    setNotice("Saved");
  }, []);
  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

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
    <>
      <ProfileScreen
        profile={data.profile}
        followerCount={data.profile.followerCount}
        isMine
        joinedCircles={joinedCircles}
        actions={
          <MyProfileActions
            onEdit={() => {
              setEditing("list");
            }}
          />
        }
        onEditStatus={() => {
          setEditing("status");
        }}
      />
      {editing === null ? null : (
        <EditProfileSheet
          profile={data.profile}
          start={editing}
          onClose={closeEditor}
          onSaved={showSaved}
        />
      )}
      {notice === null ? null : <Toast message={notice} onDone={clearNotice} />}
    </>
  );
}
