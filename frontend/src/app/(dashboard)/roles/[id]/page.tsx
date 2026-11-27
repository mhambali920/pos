"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, RotateCcw, Search, ShieldCheck } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  Heading,
  Input,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
  Text,
  useToast,
} from "@eta-ui/react";
import { apiFetch, ApiError } from "@/lib/api";
import { formatPermissionAction, groupPermissionsByModule } from "@/lib/permissions";
import type { RoleItem } from "@/lib/types";

type StatusFilter = "all" | "selected" | "unselected";

function RolePermissionsEditor({
  role,
  allPermissions,
}: {
  role: RoleItem;
  allPermissions: string[];
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedPerms, setSelectedPerms] = useState<string[]>(role.permissions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const selectedSet = useMemo(() => new Set(selectedPerms), [selectedPerms]);

  const hasChanges = useMemo(() => {
    if (selectedPerms.length !== role.permissions.length) return true;
    const orig = new Set(role.permissions);
    return selectedPerms.some((p) => !orig.has(p));
  }, [role.permissions, selectedPerms]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = groupPermissionsByModule(allPermissions);

    return groups
      .map((group) => {
        const moduleMatches =
          q !== "" &&
          (group.label.toLowerCase().includes(q) || group.module.toLowerCase().includes(q));

        const matchingPerms = group.permissions.filter((perm) => {
          const matchesQuery =
            q === "" ||
            moduleMatches ||
            perm.toLowerCase().includes(q) ||
            formatPermissionAction(perm).toLowerCase().includes(q);

          if (!matchesQuery) return false;
          if (statusFilter === "selected") return selectedSet.has(perm);
          if (statusFilter === "unselected") return !selectedSet.has(perm);
          return true;
        });

        return { ...group, permissions: matchingPerms };
      })
      .filter((group) => group.permissions.length > 0);
  }, [allPermissions, search, statusFilter, selectedSet]);

  const visiblePermissions = useMemo(
    () => filteredGroups.flatMap((g) => g.permissions),
    [filteredGroups]
  );

  const syncMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/roles/${role.id}/permissions`, {
        method: "PUT",
        body: { permissions: selectedPerms },
      }),
    onSuccess: () => {
      toast.success(`Permissions for ${role.name} updated.`);
      void queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : "Update failed."),
  });

  const togglePerm = (perm: string, nextChecked: boolean) => {
    setSelectedPerms((prev) => {
      if (nextChecked) {
        return prev.includes(perm) ? prev : [...prev, perm];
      }
      return prev.filter((p) => p !== perm);
    });
  };

  const toggleGroup = (perms: string[], nextChecked: boolean) => {
    setSelectedPerms((prev) => {
      const next = new Set(prev);
      for (const perm of perms) {
        if (nextChecked) {
          next.add(perm);
        } else {
          next.delete(perm);
        }
      }
      return Array.from(next);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Button asChild variant="outline" size="sm" className="mt-0.5 shrink-0">
            <Link href="/roles" aria-label="Back to roles">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Heading as="h1" size="xl" weight="semibold">
                {role.name}
              </Heading>
              <Badge variant="soft" color="primary" size="sm" className="font-mono">
                {selectedPerms.length} / {allPermissions.length} permissions
              </Badge>
              <Badge variant="soft" color="neutral" size="sm">
                Guard: {role.guard_name}
              </Badge>
            </div>
            <Text size="sm" variant="muted" className="mt-0.5">
              Enable or revoke module capabilities assigned to this role.
            </Text>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasChanges && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              disabled={syncMutation.isPending}
              onClick={() => setSelectedPerms(role.permissions)}
            >
              Reset
            </Button>
          )}
          <Button
            type="button"
            variant="solid"
            color="primary"
            size="sm"
            leftIcon={<Check className="h-3.5 w-3.5" />}
            isLoading={syncMutation.isPending}
            disabled={!hasChanges || syncMutation.isPending}
            onClick={() => syncMutation.mutate()}
          >
            Save Permissions
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            size="sm"
            placeholder="Filter module or permission..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftAdornment={<Search className="h-4 w-4" />}
            wrapperClassName="w-full sm:w-64"
          />

          <Tabs
            variant="underline"
            size="sm"
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <TabsList>
              <TabsTrigger value="all">All ({allPermissions.length})</TabsTrigger>
              <TabsTrigger value="selected">Enabled ({selectedPerms.length})</TabsTrigger>
              <TabsTrigger value="unselected">
                Unassigned ({Math.max(0, allPermissions.length - selectedPerms.length)})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={visiblePermissions.length === 0}
            onClick={() => toggleGroup(visiblePermissions, true)}
          >
            Select Visible
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={visiblePermissions.length === 0}
            onClick={() => toggleGroup(visiblePermissions, false)}
          >
            Clear Visible
          </Button>
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <EmptyState
          variant="bordered"
          icon={<ShieldCheck className="h-6 w-6" />}
          title="No matching permissions"
          description="Try clearing the search query or switching the filter tab."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredGroups.map((group) => {
            const selectedCount = group.permissions.filter((p) => selectedSet.has(p)).length;
            const allSelected = selectedCount === group.permissions.length;
            const someSelected = selectedCount > 0 && !allSelected;
            const groupCheckboxId = `role-perm-group-${group.module}`;

            return (
              <section
                key={group.module}
                className="flex flex-col overflow-hidden rounded-xl border border-eta-border bg-eta-base"
              >
                <div className="flex items-center justify-between gap-2 border-b border-eta-border bg-eta-subtle/50 px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Checkbox
                      id={groupCheckboxId}
                      size="sm"
                      checked={allSelected ? true : someSelected ? "indeterminate" : false}
                      onCheckedChange={() => toggleGroup(group.permissions, !allSelected)}
                    />
                    <label
                      htmlFor={groupCheckboxId}
                      className="cursor-pointer truncate text-sm font-semibold text-eta-heading"
                    >
                      {group.label}
                    </label>
                  </div>
                  <Badge
                    variant="soft"
                    color={allSelected ? "success" : someSelected ? "primary" : "neutral"}
                    size="sm"
                    className="shrink-0 font-mono"
                  >
                    {selectedCount}/{group.permissions.length}
                  </Badge>
                </div>

                <div className="divide-y divide-eta-border/50 p-1.5">
                  {group.permissions.map((perm) => {
                    const checked = selectedSet.has(perm);
                    const permCheckboxId = `role-perm-${perm}`;

                    return (
                      <div
                        key={perm}
                        className="flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition-colors hover:bg-eta-subtle/50"
                      >
                        <Checkbox
                          id={permCheckboxId}
                          size="sm"
                          className="mt-0.5"
                          checked={checked}
                          onCheckedChange={(v) => togglePerm(perm, Boolean(v))}
                        />
                        <label
                          htmlFor={permCheckboxId}
                          className="min-w-0 flex-1 cursor-pointer leading-tight"
                        >
                          <span className="block text-xs font-medium text-eta-heading">
                            {formatPermissionAction(perm)}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] text-eta-muted">
                            {perm}
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {hasChanges && (
        <div className="sticky -bottom-4 z-10 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t border-eta-border bg-eta-surface/95 px-4 py-3 backdrop-blur-sm lg:-bottom-6 lg:-mx-6 lg:px-6">
          <Text size="xs" variant="muted">
            You have unsaved permission changes for{" "}
            <span className="font-medium text-eta-heading">{role.name}</span> ({selectedPerms.length}{" "}
            selected).
          </Text>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={syncMutation.isPending}
              onClick={() => setSelectedPerms(role.permissions)}
            >
              Discard
            </Button>
            <Button
              type="button"
              variant="solid"
              color="primary"
              size="sm"
              isLoading={syncMutation.isPending}
              disabled={syncMutation.isPending}
              onClick={() => syncMutation.mutate()}
            >
              Save Permissions
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function RolePermissionsContent() {
  const params = useParams<{ id: string }>();
  const roleId = Number(params.id);

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: () => apiFetch<RoleItem[]>("/roles"),
  });

  const permissionsQuery = useQuery({
    queryKey: ["permissions"],
    queryFn: () => apiFetch<string[]>("/permissions"),
  });

  if (rolesQuery.isLoading || permissionsQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton variant="rounded" height={44} className="w-72" />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} variant="rounded" height={180} />
          ))}
        </div>
      </div>
    );
  }

  const roles = rolesQuery.data?.data ?? [];
  const allPermissions = permissionsQuery.data?.data ?? [];
  const role = roles.find((r) => r.id === roleId);

  if (rolesQuery.isError || permissionsQuery.isError || !role) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
          <Link href="/roles">Back to Roles</Link>
        </Button>
        <Alert
          status="error"
          variant="soft"
          title="Role not found"
          description={
            rolesQuery.error instanceof Error
              ? rolesQuery.error.message
              : "The requested role could not be found."
          }
        />
      </div>
    );
  }

  return (
    <RolePermissionsEditor
      key={`${role.id}-${role.permissions.join(",")}`}
      role={role}
      allPermissions={allPermissions}
    />
  );
}

export default function RolePermissionsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton variant="rounded" height={44} className="w-72" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <Skeleton key={n} variant="rounded" height={180} />
            ))}
          </div>
        </div>
      }
    >
      <RolePermissionsContent />
    </Suspense>
  );
}
