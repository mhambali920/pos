"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ShieldCheck, SlidersHorizontal } from "lucide-react";
import {
  Badge,
  Button,
  EmptyState,
  Heading,
  Input,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
} from "@eta-ui/react";
import { apiFetch } from "@/lib/api";
import { groupPermissionsByModule } from "@/lib/permissions";
import type { RoleItem } from "@/lib/types";

export default function RolesPage() {
  const [search, setSearch] = useState("");

  const rolesQuery = useQuery({
    queryKey: ["roles"],
    queryFn: () => apiFetch<RoleItem[]>("/roles"),
  });

  const permissionsQuery = useQuery({
    queryKey: ["permissions"],
    queryFn: () => apiFetch<string[]>("/permissions"),
  });

  const roles = useMemo(() => rolesQuery.data?.data ?? [], [rolesQuery.data]);
  const allPermissions = permissionsQuery.data?.data ?? [];

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return roles;

    return roles.filter(
      (role) =>
        role.name.toLowerCase().includes(q) ||
        role.permissions.some((p) => p.toLowerCase().includes(q))
    );
  }, [roles, search]);

  const totalAvailable = allPermissions.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Heading as="h1" size="xl" weight="semibold">
            Roles &amp; Permissions
          </Heading>
          <Text size="sm" variant="muted" className="mt-0.5">
            Manage enterprise roles and synchronize granular module permissions.
          </Text>
        </div>

        <Input
          size="sm"
          placeholder="Search role or permission..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftAdornment={<Search className="h-4 w-4" />}
          wrapperClassName="w-full sm:w-64"
        />
      </div>

      {rolesQuery.isLoading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <Skeleton key={n} variant="rounded" height={52} />
          ))}
        </div>
      ) : filteredRoles.length === 0 ? (
        <EmptyState
          variant="bordered"
          icon={<ShieldCheck className="h-6 w-6" />}
          title="No roles found"
          description={
            search
              ? "No roles match your search filter."
              : "No roles have been configured yet."
          }
        />
      ) : (
        <Table variant="hoverable" size="sm" containerClassName="rounded-xl border border-eta-border">
          <TableHeader>
            <TableRow>
              <TableHead>Role</TableHead>
              <TableHead>Module Coverage</TableHead>
              <TableHead>Permissions</TableHead>
              <TableHead align="right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRoles.map((role) => {
              const groups = groupPermissionsByModule(role.permissions);
              const visibleGroups = groups.slice(0, 5);
              const extraGroups = groups.slice(5);
              const ratio =
                totalAvailable > 0
                  ? Math.min(100, Math.round((role.permissions.length / totalAvailable) * 100))
                  : 0;

              return (
                <TableRow key={role.id}>
                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-eta-primary-subtle text-eta-primary">
                        <ShieldCheck className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <div className="font-medium text-eta-heading">{role.name}</div>
                        <div className="text-[11px] text-eta-muted">Guard: {role.guard_name}</div>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    {groups.length === 0 ? (
                      <span className="text-xs text-eta-muted">No permissions assigned</span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {visibleGroups.map((group) => (
                          <Badge key={group.module} variant="soft" color="neutral" size="sm">
                            {group.label} · {group.permissions.length}
                          </Badge>
                        ))}
                        {extraGroups.length > 0 && (
                          <Badge
                            variant="soft"
                            color="primary"
                            size="sm"
                            title={extraGroups
                              .map((g) => `${g.label} (${g.permissions.length})`)
                              .join(", ")}
                          >
                            +{extraGroups.length} modules
                          </Badge>
                        )}
                      </div>
                    )}
                  </TableCell>

                  <TableCell className="whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-eta-subtle">
                        <div
                          className="h-full rounded-full bg-eta-primary transition-all"
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-eta-muted">
                        {role.permissions.length}
                        {totalAvailable > 0 ? ` / ${totalAvailable}` : ""}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell align="right" className="whitespace-nowrap">
                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                    >
                      <Link href={`/roles/${role.id}`}>Manage Permissions</Link>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
