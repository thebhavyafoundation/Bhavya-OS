/**
 * Bhavya Digital Institution — Role & Capability Engine
 *
 * One account, many roles. The application computes:
 * - permissions
 * - navigation
 * - home modules
 * - notifications
 * - recommendations
 * - available actions
 *
 * Canonical role source: users.role column in SQLite.
 * Onboarding roles: student, builder, researcher.
 * Extended roles: volunteer, donor, mentor, educator.
 */

export type Role =
  | "student"
  | "builder"
  | "researcher"
  | "volunteer"
  | "donor"
  | "mentor"
  | "educator"
  | "admin"
  | "instructor"
  | "trustee"
  | "staff";

/** All roles a user can select during onboarding */
export const ONBOARDING_ROLES: Role[] = ["student", "builder", "researcher"];

/** Roles that grant institutional access (non-student) */
export const INSTITUTIONAL_ROLES: Role[] = [
  "volunteer",
  "donor",
  "researcher",
  "mentor",
  "educator",
];

/** Roles that can author content */
export const AUTHOR_ROLES: Role[] = [
  "educator",
  "researcher",
  "builder",
  "instructor",
];

/** Roles that can access Bhavya OS */
export const OS_ROLES: Role[] = [
  "educator",
  "researcher",
  "builder",
  "mentor",
  "admin",
];

/**
 * Roles permitted on operational OS tool surfaces (runtime, observability,
 * integrations). Builder and researcher are deliberately absent: both are
 * ONBOARDING_ROLES a user can self-assign, so granting them operational
 * tools would let any registered account reach them. Every role listed
 * here is assigned through an approved path only.
 */
export const OS_TOOL_ROLES: Role[] = [
  "educator",
  "mentor",
  "instructor",
  "staff",
  "admin",
];

/** Roles that can manage content (create/update/delete KOs, courses, lessons) */
export const CONTENT_MANAGEMENT_ROLES: Role[] = [
  "admin",
  "instructor",
  "educator",
];

export interface Permission {
  id: string;
  action: string;
  resource: string;
  conditions?: Record<string, unknown>;
}

export interface RoleConfig {
  role: Role;
  label: string;
  description: string;
  permissions: Permission[];
  navItems: NavItem[];
  homeModules: HomeModule[];
  notifications: NotificationPref[];
}

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  requiresRole?: Role[];
}

export interface HomeModule {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  priority: number;
  roles: Role[];
}

export interface NotificationPref {
  type: string;
  enabled: boolean;
  roles: Role[];
}

// ── Role Definitions ────────────────────────────────────────

export const ROLES: Record<Role, RoleConfig> = {
  student: {
    role: "student",
    label: "Student",
    description: "Learning and skill development",
    permissions: [
      { id: "courses:read", action: "read", resource: "courses" },
      { id: "courses:enroll", action: "enroll", resource: "courses" },
      { id: "lessons:complete", action: "complete", resource: "lessons" },
      { id: "assessments:submit", action: "submit", resource: "assessments" },
      { id: "credentials:view", action: "view", resource: "credentials" },
      { id: "community:post", action: "post", resource: "community" },
      { id: "knowledge:read", action: "read", resource: "knowledge" },
    ],
    navItems: [
      { href: "/app/learn", label: "Learn", icon: "BookOpen" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/knowledge", label: "Knowledge", icon: "Compass" },
      { href: "/app/credentials", label: "Credentials", icon: "Award" },
      { href: "/app/contributions", label: "Contributions", icon: "Heart" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "continue-learning",
        title: "Continue Learning",
        description: "Pick up where you left off.",
        href: "/app/learn",
        icon: "BookOpen",
        priority: 1,
        roles: ["student"],
      },
      {
        id: "upcoming-class",
        title: "Upcoming Class",
        description: "Next scheduled learning session.",
        href: "/app/learn",
        icon: "Calendar",
        priority: 2,
        roles: ["student"],
      },
      {
        id: "community",
        title: "Community",
        description: "Connect with peers and mentors.",
        href: "/app/community",
        icon: "Users",
        priority: 3,
        roles: ["student", "volunteer", "researcher", "mentor", "educator"],
      },
      {
        id: "credentials",
        title: "My Credentials",
        description: "View achievements and certifications.",
        href: "/app/credentials",
        icon: "Award",
        priority: 4,
        roles: ["student", "volunteer", "researcher"],
      },
    ],
    notifications: [
      { type: "course_start", enabled: true, roles: ["student"] },
      { type: "assignment_due", enabled: true, roles: ["student"] },
      { type: "grade_posted", enabled: true, roles: ["student"] },
      {
        type: "discussion_reply",
        enabled: true,
        roles: ["student", "volunteer", "researcher", "mentor", "educator"],
      },
    ],
  },

  builder: {
    role: "builder",
    label: "Builder",
    description: "Building AI-powered projects",
    permissions: [
      { id: "courses:read", action: "read", resource: "courses" },
      { id: "courses:enroll", action: "enroll", resource: "courses" },
      { id: "lessons:complete", action: "complete", resource: "lessons" },
      { id: "assessments:submit", action: "submit", resource: "assessments" },
      { id: "projects:create", action: "create", resource: "projects" },
      { id: "projects:submit", action: "submit", resource: "projects" },
      { id: "credentials:view", action: "view", resource: "credentials" },
      { id: "community:post", action: "post", resource: "community" },
      { id: "knowledge:read", action: "read", resource: "knowledge" },
    ],
    navItems: [
      { href: "/app/learn", label: "Learn", icon: "BookOpen" },
      { href: "/app/projects", label: "Projects", icon: "FlaskConical" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/knowledge", label: "Knowledge", icon: "Compass" },
      { href: "/app/credentials", label: "Credentials", icon: "Award" },
      { href: "/app/contributions", label: "Contributions", icon: "Heart" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "continue-learning",
        title: "Continue Learning",
        description: "Pick up where you left off.",
        href: "/app/learn",
        icon: "BookOpen",
        priority: 1,
        roles: ["builder"],
      },
      {
        id: "my-projects",
        title: "My Projects",
        description: "Active and completed projects.",
        href: "/app/projects",
        icon: "FlaskConical",
        priority: 2,
        roles: ["builder"],
      },
      {
        id: "community",
        title: "Community",
        description: "Connect with peers.",
        href: "/app/community",
        icon: "Users",
        priority: 3,
        roles: ["builder"],
      },
    ],
    notifications: [
      { type: "course_start", enabled: true, roles: ["builder"] },
      { type: "project_review", enabled: true, roles: ["builder"] },
      { type: "discussion_reply", enabled: true, roles: ["builder"] },
    ],
  },

  volunteer: {
    role: "volunteer",
    label: "Volunteer",
    description: "Contributing to missions and community",
    permissions: [
      { id: "missions:read", action: "read", resource: "missions" },
      { id: "missions:contribute", action: "contribute", resource: "missions" },
      { id: "events:rsvp", action: "rsvp", resource: "events" },
      { id: "community:post", action: "post", resource: "community" },
      { id: "contributions:view", action: "view", resource: "contributions" },
    ],
    navItems: [
      { href: "/app/missions", label: "Missions", icon: "TreePine" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/contributions", label: "Contributions", icon: "Heart" },
      { href: "/app/credentials", label: "Credentials", icon: "Award" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "current-opportunities",
        title: "Current Opportunities",
        description: "Volunteer activities needing your help.",
        href: "/app/missions",
        icon: "TreePine",
        priority: 1,
        roles: ["volunteer"],
      },
      {
        id: "upcoming-event",
        title: "Upcoming Event",
        description: "Next volunteer event.",
        href: "/app/community",
        icon: "Calendar",
        priority: 2,
        roles: ["volunteer"],
      },
      {
        id: "my-contributions",
        title: "My Contributions",
        description: "Track your volunteer impact.",
        href: "/app/contributions",
        icon: "Heart",
        priority: 3,
        roles: ["volunteer"],
      },
      {
        id: "mission-updates",
        title: "Mission Updates",
        description: "Latest from our forest and heritage missions.",
        href: "/app/missions",
        icon: "TreePine",
        priority: 4,
        roles: ["volunteer"],
      },
    ],
    notifications: [
      { type: "event_reminder", enabled: true, roles: ["volunteer"] },
      { type: "mission_update", enabled: true, roles: ["volunteer"] },
      { type: "volunteer_application", enabled: true, roles: ["volunteer"] },
    ],
  },

  donor: {
    role: "donor",
    label: "Donor",
    description: "Supporting Bhavya Foundation's mission",
    permissions: [
      { id: "donations:view", action: "view", resource: "donations" },
      { id: "impact:read", action: "read", resource: "impact" },
      { id: "reports:read", action: "read", resource: "reports" },
      { id: "receipts:download", action: "download", resource: "receipts" },
    ],
    navItems: [
      { href: "/app", label: "Giving Overview", icon: "Home" },
      { href: "/app/missions", label: "Impact", icon: "TreePine" },
      { href: "/app/credentials", label: "Receipts", icon: "Award" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "giving-overview",
        title: "Giving Overview",
        description: "Your donations and their impact.",
        href: "/app",
        icon: "Heart",
        priority: 1,
        roles: ["donor"],
      },
      {
        id: "projects-supported",
        title: "Projects Supported",
        description: "See what your donations are funding.",
        href: "/app/missions",
        icon: "TreePine",
        priority: 2,
        roles: ["donor"],
      },
      {
        id: "impact-updates",
        title: "Impact Updates",
        description: "Latest reports from the field.",
        href: "/app/missions",
        icon: "Compass",
        priority: 3,
        roles: ["donor"],
      },
      {
        id: "tax-receipts",
        title: "Tax Receipts",
        description: "Download donation receipts.",
        href: "/app/credentials",
        icon: "Download",
        priority: 4,
        roles: ["donor"],
      },
    ],
    notifications: [
      { type: "donation_receipt", enabled: true, roles: ["donor"] },
      { type: "impact_report", enabled: true, roles: ["donor"] },
      { type: "project_update", enabled: true, roles: ["donor"] },
    ],
  },

  researcher: {
    role: "researcher",
    label: "Researcher",
    description: "Contributing to knowledge and discovery",
    permissions: [
      { id: "knowledge:create", action: "create", resource: "knowledge" },
      { id: "knowledge:edit", action: "edit", resource: "knowledge" },
      { id: "research:read", action: "read", resource: "research" },
      { id: "research:contribute", action: "contribute", resource: "research" },
      { id: "publications:view", action: "view", resource: "publications" },
      { id: "community:post", action: "post", resource: "community" },
    ],
    navItems: [
      { href: "/app/research", label: "Research", icon: "FlaskConical" },
      { href: "/app/projects", label: "Projects", icon: "FlaskConical" },
      { href: "/app/knowledge", label: "Knowledge", icon: "Compass" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/contributions", label: "Contributions", icon: "Heart" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "active-research",
        title: "Active Research",
        description: "Projects you're contributing to.",
        href: "/app/research",
        icon: "FlaskConical",
        priority: 1,
        roles: ["researcher"],
      },
      {
        id: "knowledge-objects",
        title: "Knowledge Objects",
        description: "Objects you've created or contributed to.",
        href: "/app/knowledge",
        icon: "Compass",
        priority: 2,
        roles: ["researcher"],
      },
      {
        id: "collaborations",
        title: "Collaborations",
        description: "Research partnerships.",
        href: "/app/research",
        icon: "Users",
        priority: 3,
        roles: ["researcher"],
      },
      {
        id: "publications",
        title: "Publications",
        description: "Your published work.",
        href: "/app/contributions",
        icon: "BookOpen",
        priority: 4,
        roles: ["researcher"],
      },
    ],
    notifications: [
      { type: "research_cited", enabled: true, roles: ["researcher"] },
      { type: "collaboration_invite", enabled: true, roles: ["researcher"] },
      { type: "knowledge_review", enabled: true, roles: ["researcher"] },
    ],
  },

  mentor: {
    role: "mentor",
    label: "Mentor",
    description: "Guiding and supporting learners",
    permissions: [
      { id: "students:view", action: "view", resource: "students" },
      { id: "courses:read", action: "read", resource: "courses" },
      { id: "community:post", action: "post", resource: "community" },
      { id: "community:mentor", action: "mentor", resource: "community" },
      { id: "credentials:issue", action: "issue", resource: "credentials" },
    ],
    navItems: [
      { href: "/app/learn", label: "Mentoring", icon: "BookOpen" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/credentials", label: "Credentials", icon: "Award" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "my-mentees",
        title: "My Mentees",
        description: "Students you're currently mentoring.",
        href: "/app/learn",
        icon: "Users",
        priority: 1,
        roles: ["mentor"],
      },
      {
        id: "upcoming-sessions",
        title: "Upcoming Sessions",
        description: "Scheduled mentoring sessions.",
        href: "/app/learn",
        icon: "Calendar",
        priority: 2,
        roles: ["mentor"],
      },
      {
        id: "community",
        title: "Community",
        description: "Guide and support learners.",
        href: "/app/community",
        icon: "Users",
        priority: 3,
        roles: ["mentor"],
      },
    ],
    notifications: [
      { type: "mentee_request", enabled: true, roles: ["mentor"] },
      { type: "session_reminder", enabled: true, roles: ["mentor"] },
      { type: "mentee_progress", enabled: true, roles: ["mentor"] },
    ],
  },

  educator: {
    role: "educator",
    label: "Educator",
    description: "Creating courses and educational content",
    permissions: [
      { id: "courses:create", action: "create", resource: "courses" },
      { id: "courses:edit", action: "edit", resource: "courses" },
      { id: "lessons:create", action: "create", resource: "lessons" },
      { id: "assessments:create", action: "create", resource: "assessments" },
      { id: "credentials:issue", action: "issue", resource: "credentials" },
      { id: "community:post", action: "post", resource: "community" },
    ],
    navItems: [
      { href: "/app/learn", label: "Courses", icon: "BookOpen" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/contributions", label: "Contributions", icon: "Heart" },
      { href: "/studio", label: "Studio", icon: "FlaskConical" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "my-courses",
        title: "My Courses",
        description: "Courses you've created.",
        href: "/app/learn",
        icon: "BookOpen",
        priority: 1,
        roles: ["educator"],
      },
      {
        id: "student-progress",
        title: "Student Progress",
        description: "How your students are doing.",
        href: "/app/learn",
        icon: "Users",
        priority: 2,
        roles: ["educator"],
      },
      {
        id: "content-studio",
        title: "Content Studio",
        description: "Create and manage educational content.",
        href: "/studio",
        icon: "FlaskConical",
        priority: 3,
        roles: ["educator"],
      },
    ],
    notifications: [
      { type: "course_published", enabled: true, roles: ["educator"] },
      { type: "student_enrolled", enabled: true, roles: ["educator"] },
      { type: "assessment_submitted", enabled: true, roles: ["educator"] },
    ],
  },

  instructor: {
    role: "instructor",
    label: "Instructor",
    description: "Can create and manage educational content",
    permissions: [
      { id: "courses:read", action: "read", resource: "courses" },
      { id: "courses:create", action: "create", resource: "courses" },
      { id: "courses:update", action: "update", resource: "courses" },
      { id: "lessons:create", action: "create", resource: "lessons" },
      { id: "lessons:update", action: "update", resource: "lessons" },
      { id: "knowledge:create", action: "create", resource: "knowledge" },
      { id: "knowledge:update", action: "update", resource: "knowledge" },
      { id: "students:read", action: "read", resource: "students" },
      { id: "assessments:read", action: "read", resource: "assessments" },
    ],
    navItems: [
      { href: "/studio", label: "Studio", icon: "FlaskConical" },
      { href: "/app/learn", label: "Courses", icon: "BookOpen" },
      { href: "/app/knowledge", label: "Knowledge", icon: "Compass" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "content-studio",
        title: "Content Studio",
        description: "Create and manage educational content.",
        href: "/studio",
        icon: "FlaskConical",
        priority: 1,
        roles: ["instructor"],
      },
      {
        id: "student-progress",
        title: "Student Progress",
        description: "How your students are doing.",
        href: "/app/learn",
        icon: "Users",
        priority: 2,
        roles: ["instructor"],
      },
    ],
    notifications: [
      { type: "course_published", enabled: true, roles: ["instructor"] },
      { type: "student_enrolled", enabled: true, roles: ["instructor"] },
      { type: "assessment_submitted", enabled: true, roles: ["instructor"] },
    ],
  },
  staff: {
    role: "staff",
    label: "Staff",
    description:
      "Operating missions, volunteers, and content. Assigned through an approved path only — never self-selected.",
    permissions: [
      { id: "missions:manage", action: "manage", resource: "missions" },
      { id: "missions:read", action: "read", resource: "missions" },
      { id: "volunteers:manage", action: "manage", resource: "volunteers" },
      { id: "content:manage", action: "manage", resource: "content" },
      { id: "knowledge:read", action: "read", resource: "knowledge" },
      { id: "community:post", action: "post", resource: "community" },
    ],
    navItems: [
      { href: "/os", label: "Operations", icon: "LayoutDashboard" },
      { href: "/studio", label: "Studio", icon: "FlaskConical" },
      { href: "/app/missions", label: "Missions", icon: "TreePine" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "operations",
        title: "Operations",
        description: "Institutional operating picture.",
        href: "/os",
        icon: "LayoutDashboard",
        priority: 1,
        roles: ["staff"],
      },
      {
        id: "missions",
        title: "Missions",
        description: "Programs you operate.",
        href: "/app/missions",
        icon: "TreePine",
        priority: 2,
        roles: ["staff"],
      },
      {
        id: "community",
        title: "Community",
        description: "Volunteers and members.",
        href: "/app/community",
        icon: "Users",
        priority: 3,
        roles: ["staff"],
      },
    ],
    notifications: [
      { type: "mission_update", enabled: true, roles: ["staff"] },
      { type: "volunteer_application", enabled: true, roles: ["staff"] },
      { type: "content_review", enabled: true, roles: ["staff"] },
    ],
  },
  trustee: {
    role: "trustee",
    label: "Trustee",
    description:
      "Institutional governance and oversight. Assigned through an approved path only — never self-selected.",
    permissions: [
      { id: "governance:read", action: "read", resource: "governance" },
      { id: "governance:approve", action: "approve", resource: "governance" },
      { id: "reports:read", action: "read", resource: "reports" },
      { id: "programs:read", action: "read", resource: "programs" },
      { id: "documents:read", action: "read", resource: "documents" },
      { id: "knowledge:read", action: "read", resource: "knowledge" },
      { id: "community:post", action: "post", resource: "community" },
    ],
    navItems: [
      { href: "/os/trustee", label: "Trustee Workspace", icon: "Scale" },
      { href: "/os/governance", label: "Governance", icon: "FileText" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "governance-overview",
        title: "Governance Overview",
        description: "Documents, policies, and decisions.",
        href: "/os/trustee",
        icon: "Scale",
        priority: 1,
        roles: ["trustee"],
      },
      {
        id: "reports",
        title: "Institutional Reports",
        description: "Programs and transparency reports.",
        href: "/os/trustee",
        icon: "FileText",
        priority: 2,
        roles: ["trustee"],
      },
      {
        id: "community",
        title: "Community",
        description: "Connect with the institution.",
        href: "/app/community",
        icon: "Users",
        priority: 3,
        roles: ["trustee"],
      },
    ],
    notifications: [
      { type: "governance_decision", enabled: true, roles: ["trustee"] },
      { type: "report_published", enabled: true, roles: ["trustee"] },
      { type: "approval_requested", enabled: true, roles: ["trustee"] },
    ],
  },

  admin: {
    role: "admin",
    label: "Administrator",
    description: "Full institutional access and management",
    permissions: [
      { id: "courses:read", action: "read", resource: "courses" },
      { id: "courses:create", action: "create", resource: "courses" },
      { id: "courses:update", action: "update", resource: "courses" },
      { id: "courses:delete", action: "delete", resource: "courses" },
      { id: "lessons:create", action: "create", resource: "lessons" },
      { id: "lessons:update", action: "update", resource: "lessons" },
      { id: "knowledge:create", action: "create", resource: "knowledge" },
      { id: "knowledge:update", action: "update", resource: "knowledge" },
      { id: "knowledge:delete", action: "delete", resource: "knowledge" },
      { id: "users:read", action: "read", resource: "users" },
      { id: "users:update", action: "update", resource: "users" },
      { id: "users:delete", action: "delete", resource: "users" },
      { id: "roles:assign", action: "assign", resource: "roles" },
      { id: "os:admin", action: "admin", resource: "os" },
      { id: "governance:manage", action: "manage", resource: "governance" },
    ],
    navItems: [
      { href: "/os", label: "OS Dashboard", icon: "LayoutDashboard" },
      { href: "/os/admin", label: "Admin", icon: "Settings" },
      { href: "/studio", label: "Studio", icon: "FlaskConical" },
      { href: "/os/governance", label: "Governance", icon: "Scale" },
      { href: "/app/community", label: "Community", icon: "Users" },
      { href: "/app/profile", label: "Profile", icon: "User" },
    ],
    homeModules: [
      {
        id: "os-overview",
        title: "OS Overview",
        description: "Institutional operating system.",
        href: "/os",
        icon: "LayoutDashboard",
        priority: 1,
        roles: ["admin"],
      },
      {
        id: "admin-panel",
        title: "Admin Panel",
        description: "Manage users, roles, and content.",
        href: "/os/admin",
        icon: "Settings",
        priority: 2,
        roles: ["admin"],
      },
      {
        id: "content-studio",
        title: "Content Studio",
        description: "Create and manage educational content.",
        href: "/studio",
        icon: "FlaskConical",
        priority: 3,
        roles: ["admin"],
      },
    ],
    notifications: [
      { type: "course_published", enabled: true, roles: ["admin"] },
      { type: "user_registered", enabled: true, roles: ["admin"] },
      { type: "system_alert", enabled: true, roles: ["admin"] },
    ],
  },
};

// ── Engine Functions ────────────────────────────────────────

/**
 * Check if a user role has a specific permission.
 * Canonical authorization check for API routes.
 */
export function roleHasPermission(role: Role, permissionId: string): boolean {
  const config = ROLES[role];
  return config?.permissions.some((p) => p.id === permissionId) ?? false;
}

/**
 * Check if a user role is in a list of allowed roles.
 * Canonical role check for API routes.
 */
export function roleIsAllowed(role: Role, allowedRoles: Role[]): boolean {
  return allowedRoles.includes(role);
}

export function hasPermission(roles: Role[], permissionId: string): boolean {
  return roles.some((role) => {
    const config = ROLES[role];
    return config?.permissions.some((p) => p.id === permissionId);
  });
}

export function getNavItems(roles: Role[]): NavItem[] {
  const allNav = new Map<string, NavItem>();

  for (const role of roles) {
    const config = ROLES[role];
    if (!config) continue;

    for (const item of config.navItems) {
      if (!allNav.has(item.href)) {
        allNav.set(item.href, item);
      }
    }
  }

  return Array.from(allNav.values());
}

export function getHomeModules(roles: Role[]): HomeModule[] {
  const modules = new Map<string, HomeModule>();

  for (const role of roles) {
    const config = ROLES[role];
    if (!config) continue;

    for (const mod of config.homeModules) {
      if (mod.roles.some((r) => roles.includes(r))) {
        if (!modules.has(mod.id)) {
          modules.set(mod.id, mod);
        }
      }
    }
  }

  return Array.from(modules.values()).sort((a, b) => a.priority - b.priority);
}

export function getNotifications(roles: Role[]): NotificationPref[] {
  const notifs = new Map<string, NotificationPref>();

  for (const role of roles) {
    const config = ROLES[role];
    if (!config) continue;

    for (const notif of config.notifications) {
      if (!notifs.has(notif.type)) {
        notifs.set(notif.type, { ...notif, roles: [role] });
      } else {
        const existing = notifs.get(notif.type)!;
        existing.roles.push(role);
      }
    }
  }

  return Array.from(notifs.values());
}

export function getRoleLabel(roles: Role[]): string {
  if (roles.length === 1) return ROLES[roles[0]]?.label ?? roles[0];
  if (roles.length <= 3)
    return roles.map((r) => ROLES[r]?.label ?? r).join(", ");
  return `${roles.length} roles`;
}

export function isMultiRole(roles: Role[]): boolean {
  return roles.length > 1;
}

/**
 * Post-login destination per primary role. Every destination is a real,
 * permitted route for that role — never a placeholder.
 */
export function roleHome(role: Role): string {
  switch (role) {
    case "admin":
      return "/os";
    case "trustee":
      return "/os/trustee";
    case "staff":
      return "/os";
    case "educator":
    case "instructor":
      return "/studio";
    case "volunteer":
      return "/app/missions";
    case "donor":
      return "/os/donor";
    case "mentor":
      return "/app/community";
    case "researcher":
      return "/app/research";
    case "builder":
      return "/app/projects";
    case "student":
    default:
      return "/dashboard";
  }
}
