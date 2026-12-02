export type Role = "admin" | "event_admin" | "crew";
export type EventStatus = "draft" | "open" | "live" | "closed";
export type InvitationStatus =
  "unissued" | "invited" | "pending" | "approved" | "rejected" | "cancelled";
export interface Staff {
  email: string;
  name: string;
  role: Role;
  eventIds: string[];
  active: boolean;
  principalId?: string;
}
export interface Event {
  id: string;
  name: string;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  status: EventStatus;
  capacity: number | null;
  createdAt: string;
  version: string;
}
export interface Parent {
  firstName: string;
  lastName: string;
}
export interface Child {
  id: string;
  firstName: string;
  lastName: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  everCheckedIn?: boolean;
}
export type Place = "main" | "reserve" | "released";
export const placeLabels: Record<Place, string> = {
  main: "Lista główna",
  reserve: "Lista rezerwowa",
  released: "Miejsce zwolnione",
};
export function holdsPlace(invitation: Pick<Invitation, "place">) {
  return !invitation.place || invitation.place === "main";
}
export function onMainList(i: Pick<Invitation, "place" | "status">) {
  return (
    holdsPlace(i) &&
    i.status !== "cancelled" &&
    (i.place === "main" || i.status === "approved")
  );
}
type SinglePlace = Pick<
  Invitation,
  "place" | "children" | "maxChildren" | "pastAdmissions" | "status"
>;
export function canReleasePlace(invitation: SinglePlace) {
  return (
    (onMainList(invitation) ||
      (invitation.place === "main" && invitation.status === "cancelled")) &&
    canMovePlace(invitation)
  );
}
export function canMovePlace(invitation: SinglePlace) {
  return (
    holdsPlace(invitation) &&
    invitation.maxChildren === 1 &&
    invitation.children.length === 1 &&
    !invitation.pastAdmissions &&
    !invitation.children.some(
      (child) => child.everCheckedIn || child.checkedInAt || child.checkedOutAt,
    )
  );
}
export interface Invitation {
  place?: Place;
  rosterNumber?: number;
  address?: string;
  printRef?: string;
  id: string;
  eventId: string;
  phone: string;
  secondPhone: string;
  email: string;
  maxChildren: number;
  parents: Parent[];
  children: Child[];
  pastAdmissions?: number;
  status: InvitationStatus;
  note: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  registrationHash: string;
  qrToken: string;
  version: string;
}
export interface Audit {
  invitationIds?: string[];
  id: string;
  invitationId?: string;
  at: string;
  actor: string;
  action: string;
  reason?: string;
  changes: { field: string; before: unknown; after: unknown }[];
}
export type InvitationView = Omit<Invitation, "registrationHash">;
export interface Profile {
  invitation: InvitationView;
  history: Audit[];
}
export interface Settings {
  paused: boolean;
  message: string;
}
export interface Me {
  user: Staff;
  local: boolean;
}
export const eventStatusLabels: Record<EventStatus, string> = {
  draft: "Szkic",
  open: "Zapisy otwarte",
  live: "W trakcie",
  closed: "Zakończone",
};
export const invitationStatusLabels: Record<InvitationStatus, string> = {
  unissued: "Do wydania",
  invited: "Link utworzony",
  pending: "Do weryfikacji",
  approved: "Zaakceptowane",
  rejected: "Odrzucone",
  cancelled: "Anulowane",
};
export const roleLabels: Record<Role, string> = {
  admin: "Administrator",
  event_admin: "Administrator wydarzenia",
  crew: "Obsługa wejścia",
};
