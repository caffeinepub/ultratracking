import { useActor } from "@caffeineai/core-infrastructure";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createActor } from "../backend";
import type { Backend } from "../backend";
import { UserRole } from "../types";

// Central hook to get typed backend actor
export function useBackend() {
  const { actor, isFetching } = useActor<Backend>(createActor);
  return { actor, isFetching };
}

// Role query hook — fetches role once identity is ready
function useCallerRole() {
  const { actor, isFetching } = useBackend();
  const { identity } = useInternetIdentity();

  return useQuery<UserRole>({
    queryKey: ["callerRole", identity?.getPrincipal().toString()],
    queryFn: async () => {
      if (!actor) return UserRole.guest;
      try {
        return await actor.getCallerUserRole();
      } catch {
        return UserRole.guest;
      }
    },
    enabled: !!actor && !isFetching && !!identity,
    staleTime: 60_000,
    retry: false,
  });
}

export interface AuthState {
  isAuthenticated: boolean;
  principal: string | null;
  login: () => void;
  logout: () => void;
  isAdmin: boolean;
  isCustomer: boolean;
  isLoading: boolean;
}

export function useAuth(): AuthState {
  const { identity, login, clear } = useInternetIdentity();
  const queryClient = useQueryClient();
  const { data: role, isLoading: roleLoading } = useCallerRole();

  const isAuthenticated = !!identity;
  const principal = identity ? identity.getPrincipal().toString() : null;

  const logout = () => {
    clear();
    queryClient.clear();
  };

  const isAdmin = role === UserRole.admin;
  const isCustomer = role === UserRole.user;
  const isLoading = roleLoading && isAuthenticated;

  return {
    isAuthenticated,
    principal,
    login,
    logout,
    isAdmin,
    isCustomer,
    isLoading,
  };
}
