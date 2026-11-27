import { useEffect, useState } from 'react';
import { useSelector,useDispatch } from 'react-redux';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  History,
  Truck,
  Users,
  Building2,
  Receipt,
  BarChart3,
  Bell,
  UserCog,
  Settings,
  HandCoins,
  ChevronDown,
  PlusCircle,
  MessageSquare,
  type LucideIcon,
} from 'lucide-react';
import { GetToken, GetToggle, GetUserDetails, SetToggle } from '../Features/AppSlice';
import { ROLE_ACCESS, normalizeRole } from '../auth/roleAccess';
import { NavLink, useLocation } from 'react-router-dom';
import Logo from "../assets/Logo.png"
import { useGetLoansQuery } from '../Features/api/DataSlice';
interface NavItem {
  label: string;
  icon: LucideIcon;
  path?: string;
  children?: { label: string; path: string; icon: LucideIcon }[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  {
    label: 'Inventory',
    icon: Package,
    children: [
      { label: 'Inventory', path: '/inventory', icon: Package },
      { label: 'Product search', path: '/search', icon: ShoppingCart },
      { label: 'Add product', path: '/add product', icon: Truck },
    ],
  },
  {
    label: 'Sales',
    icon: ShoppingCart,
    children: [
      { label: 'Sales (POS)', path: '/sales-pos', icon: ShoppingCart },
      { label: 'Sales history', path: '/sales-history', icon: History },
      { label: 'Customers', path: '/customers', icon: Users },
    ],
  },
  {
    label: 'Loans',
    icon: HandCoins,
    children: [
      { label: 'Open loans', path: '/loans', icon: HandCoins },
      { label: 'Paid loans', path: '/loans/paid', icon: History },
    ],
  },
  {
    label: 'Purchasing',
    icon: Truck,
    children: [
      { label: 'Purchase orders', path: '/purchase', icon: Truck },
      { label: 'Suppliers', path: '/suppliers', icon: Building2 },
    ],
  },
  {
    label: 'Expenses',
    icon: Receipt,
    children: [
      { label: 'Expense overview', path: '/expenses', icon: Receipt },
      { label: 'Add expense', path: '/expenses/new', icon: PlusCircle },
    ],
  },
  {
    label: 'Insights',
    icon: BarChart3,
    children: [
      { label: 'Reports', path: '/reports', icon: BarChart3 },
      { label: 'Notifications', path: '/notifications', icon: Bell },
    ],
  },
  { label: 'Users & roles', path: '/users-and-roles', icon: UserCog },
  { label: 'Messages', icon: MessageSquare, path: '/messages' },
    { label: 'Settings', path: '/settings', icon: Settings },
     
]


export default function Sidebar() {
 
  const Open:boolean=useSelector(GetToggle)
  const dispatch=useDispatch()
  const location = useLocation();
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const role = normalizeRole((useSelector(GetUserDetails) as { Role?: string } | null)?.Role);
  const token = useSelector(GetToken);
  const [loanAlertDate, setLoanAlertDate] = useState('');
  const { data: loansResponse } = useGetLoansQuery(undefined, {
    skip: !token,
    pollingInterval: 60000,
  });
  useEffect(() => {
    const updateLoanAlertDate = () => {
      setLoanAlertDate(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
    };
    const timer = window.setTimeout(updateLoanAlertDate, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const upcomingLoanAlerts = (loansResponse?.loans ?? []).filter((loan: {
    DueDate?: string;
    PaidDate?: string;
  }) => !loan.PaidDate && loan.DueDate && loan.DueDate <= loanAlertDate).length;
  const hasAccess = (path: string) => Boolean(token && ROLE_ACCESS[role].includes(path));
  const visibleNavItems = navItems.flatMap((item) => {
    if (item.path) return hasAccess(item.path) ? [item] : [];
    const children = item.children?.filter((child) => hasAccess(child.path)) ?? [];
    return children.length ? [{ ...item, children }] : [];
  });
  const isPathActive = (path: string) =>
    location.pathname === path ||
    (path === '/inventory' && location.pathname.startsWith('/inventory/'));

  return (
    <div className= {` flex flex-col h-full`}>
      {/* Logo */}
      <div className={`${!Open?'hidden':'block'} transition-all ease-in-out flex items-center gap-3 px-6 py-6`}>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-greenLight">
      <img src={Logo} width={100} height={100} className='rounded-full'/>
          {/* <Leaf className="text-brand-green" size={22} /> */}
        </div>
        <div>
          <p className="text-[15px] font-extrabold leading-tight tracking-tight text-gray-900">
            AL MALIK
          </p>
          <p className="text-[10px] font-semibold leading-tight text-brand-green">
            ISLAMIC MEDICINE
          </p>
          <p className="text-[9px] italic leading-tight text-gray-400">Healing through Sunnah</p>
        </div>
             <button
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 hover:text-gray-900 lg:hidden"
          onClick={() => dispatch(SetToggle(!Open ))}
          aria-label="Close navigation"
        >
          ✕
        </button>
      </div>

<div className={`${Open?'hidden':'block'} transition-all ease-in-out flex items-center gap-3 px-6 py-6`}>
    <img src={Logo} width={100} height={100} className='rounded-full'/>
</div>

      {/* Nav */}
      <nav className={`flex-col w-full ${Open?'justify-center':'justify-center'} flex-1 overflow-y-auto px-3 pb-4`}>
        <ul className={` space-y-1`}>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            if (item.children) {
              const isGroupActive = item.children.some((child) => isPathActive(child.path));
              const isExpanded = expandedGroups[item.label] ?? isGroupActive;
              const firstChild = item.children[0];
              return (
                <li key={item.label}>
                  {Open ? (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedGroups((groups) => ({ ...groups, [item.label]: !isExpanded }))}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${isGroupActive ? 'bg-emerald-50 text-brand-green' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
                    >
                      <Icon size={17} />
                      <span className="flex-1">{item.label}</span>
                      <ChevronDown size={16} className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  ) : (
                    <NavLink
                      to={firstChild.path}
                      title={item.label}
                      aria-label={item.label}
                      className={`flex w-full items-center justify-center rounded-lg px-3 py-2.5 transition-colors ${
                        isGroupActive ? 'bg-brand-green text-black shadow-sm' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <Icon size={20} />
                    </NavLink>
                  )}
                  {Open && isExpanded && (
                    <ul className="ml-5 mt-1 space-y-1 border-l border-gray-200 pl-3">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        return (
                          <li key={child.path}>
                            <NavLink
                              to={child.path}
                              end={child.path !== '/inventory'}
                              className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                                isActive
                                  ? 'bg-green-50 text-brand-green'
                                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                              }`}
                            >
                              <ChildIcon size={15} />
                              {child.label}
                              {child.path === '/notifications' && upcomingLoanAlerts > 0 && (
                                <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white" aria-label={`${upcomingLoanAlerts} loan payment reminders`}>
                                  {upcomingLoanAlerts}
                                </span>
                              )}
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            }
            if (!item.path) return null;
            return (
              <li key={item.label}>
                <NavLink
                to={item.path}
                end={item.path === '/'}
                  className={({ isActive }) => ` flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-green text-black shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <Icon className={`${!Open?'w-full':null}`} size={`${Open?17:20}`} />
                  <span className={`${!Open?'hidden':'block'} transition-all ease-in-out`}>{item.label}</span>
                  {item.path === '/notifications' && upcomingLoanAlerts > 0 && (
                    <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white" aria-label={`${upcomingLoanAlerts} loan payment reminders`}>
                      {upcomingLoanAlerts}
                    </span>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
