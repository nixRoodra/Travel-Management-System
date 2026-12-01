import { NavSection } from '../shared/models/navigation.model';
import { UserRole } from '../shared/models/role.model';

export interface RouteOrientation {
  readonly section: string;
  readonly view: string;
}

interface SubrouteOrientationRule {
  readonly pattern: RegExp;
  readonly orientation: RouteOrientation;
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    title: 'Overview',
    items: [
      {
        label: 'Dashboard',
        route: '/dashboard',
        icon: 'dashboard',
        roles: ['Employee', 'Manager', 'Finance', 'Admin'],
      },
    ],
  },
  {
    title: 'My Travel & Expenses',
    items: [
      {
        label: 'Travel Requests',
        route: '/travel-requests',
        icon: 'flight_takeoff',
        roles: ['Employee', 'Manager'],
      },
      {
        label: 'My Trips',
        route: '/my-trips',
        icon: 'luggage',
        roles: ['Employee', 'Manager'],
      },
      {
        label: 'Itinerary',
        route: '/itinerary',
        icon: 'timeline',
        roles: ['Employee', 'Manager'],
      },
      {
        label: 'Expense Claims',
        route: '/expense-claims',
        icon: 'receipt_long',
        roles: ['Employee', 'Manager'],
      },
      {
        label: 'Reimbursements',
        route: '/reimbursements',
        icon: 'account_balance_wallet',
        roles: ['Employee', 'Manager'],
      },
    ],
  },
  {
    title: 'Manager',
    items: [
      {
        label: 'Team Approvals',
        route: '/manager/approvals',
        icon: 'fact_check',
        roles: ['Manager'],
      },
    ],
  },
  {
    title: 'Finance',
    items: [
      {
        label: 'Travel Approvals',
        route: '/finance/approvals',
        icon: 'approval',
        roles: ['Finance'],
      },
      {
        label: 'Expense Reviews',
        route: '/finance/expense-reviews',
        icon: 'rate_review',
        roles: ['Finance'],
      },
      {
        label: 'Reimbursements',
        route: '/finance/reimbursements',
        icon: 'payments',
        roles: ['Finance'],
      },
      {
        label: 'History Logs',
        route: '/finance/history',
        icon: 'history',
        roles: ['Finance'],
      },
    ],
  },
  {
    title: 'Administration',
    items: [
      {
        label: 'Employees',
        route: '/admin/employees',
        icon: 'group',
        roles: ['Admin'],
      },
      {
        label: 'Travel Policies',
        route: '/admin/travel-policies',
        icon: 'policy',
        roles: ['Admin'],
      },
    ],
  },
];

const SUBROUTE_ORIENTATION_RULES: readonly SubrouteOrientationRule[] = [
  {
    pattern: /^\/travel-requests\/new$/,
    orientation: { section: 'My Travel & Expenses', view: 'New Travel Request' },
  },
  {
    pattern: /^\/travel-requests\/[^/]+\/edit$/,
    orientation: { section: 'My Travel & Expenses', view: 'Edit Travel Request' },
  },
  {
    pattern: /^\/travel-requests\/[^/]+$/,
    orientation: { section: 'My Travel & Expenses', view: 'Request Details' },
  },
  {
    pattern: /^\/finance\/expense-reviews\/[^/]+$/,
    orientation: { section: 'Finance', view: 'Inspect Expense Claim' },
  },
  {
    pattern: /^\/finance\/reimbursements\/[^/]+$/,
    orientation: { section: 'Finance', view: 'Reimbursement Details' },
  },
  {
    pattern: /^\/admin\/employees\/new$/,
    orientation: { section: 'Administration', view: 'Create Employee' },
  },
  {
    pattern: /^\/admin\/employees\/[^/]+\/edit$/,
    orientation: { section: 'Administration', view: 'Edit Employee' },
  },
  {
    pattern: /^\/admin\/travel-policies\/new$/,
    orientation: { section: 'Administration', view: 'Create Travel Policy' },
  },
  {
    pattern: /^\/admin\/travel-policies\/[^/]+\/edit$/,
    orientation: { section: 'Administration', view: 'Edit Travel Policy' },
  },
  {
    pattern: /^\/forbidden$/,
    orientation: { section: 'Security', view: 'Access Denied' },
  },
];

/**
 * Normalizes a router URL by stripping query/hash fragments and trailing slashes,
 * then resolves `{ section, view }` strictly against static subroute and NAV_SECTIONS allowlists.
 */
export function resolveRouteOrientation(rawUrl: string, role: UserRole): RouteOrientation {
  const path = rawUrl.split(/[?#]/)[0].replace(/\/+$/, '') || '/';

  const subrouteMatch = SUBROUTE_ORIENTATION_RULES.find((rule) => rule.pattern.test(path));
  if (subrouteMatch) {
    return subrouteMatch.orientation;
  }

  for (const section of NAV_SECTIONS) {
    const itemMatch = section.items.find((item) => item.route === path);
    if (itemMatch) {
      return { section: section.title, view: itemMatch.label };
    }
  }

  return { section: `${role} Workspace`, view: 'Portal' };
}
