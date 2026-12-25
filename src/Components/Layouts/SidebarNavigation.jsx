// src/config/navigationConfig.js
import DashboardIcon from "@mui/icons-material/Dashboard";
import PersonSearchIcon from "@mui/icons-material/PersonSearch";
import AddHomeIcon from "@mui/icons-material/AddHome";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import SwitchAccountIcon from "@mui/icons-material/SwitchAccount";
import EmojiPeopleIcon from "@mui/icons-material/EmojiPeople";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import LanguageIcon from "@mui/icons-material/Language";
import WorkOutlineIcon from '@mui/icons-material/WorkOutline';
import HubIcon from "@mui/icons-material/Hub";
import GridViewIcon from "@mui/icons-material/GridView";
import GroupIcon from "@mui/icons-material/Group";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ArticleIcon from '@mui/icons-material/Article';
import SchoolIcon from '@mui/icons-material/School';
import SettingsIcon from '@mui/icons-material/Settings';
import CardMembershipIcon from '@mui/icons-material/CardMembership';
import EventIcon from '@mui/icons-material/Event';


export const NAVIGATION = [
    {
      title: "Main Dashboard",
      segment: "/wayabroadadmin/admin/dashboard",
      icon: <DashboardIcon />,
      description: "View main dashboard",
    roles: ["superAdmin", "branch", "staff"],
    },
    {
      title: "Inquiry Management",
      segment: "/wayabroadadmin/admin/abroadinquiry",
      icon: <PersonSearchIcon />,
      description: "Manage inquiries",
      system: "Lead Management Software", 
      roles: ["superAdmin", "branch",  "staff"],
    },
    {
      title: "Application Management",
      segment: "/wayabroadadmin/admin/application/dashboard",
      icon: <AddHomeIcon />,
      description: "Manage Application",
      system: "Application Management Software", 
      roles: ["superAdmin", "branch",  "staff"],
    },
    {
      title: "Registration Management",
      segment: "/wayabroadadmin/admin/registration",
      icon: <ReceiptLongIcon />,
      description: "Manage Registration",
      system: "Registration Management Software", 
      roles: ["superAdmin", "branch",  "staff"],
    },
    // {
    //   title: "Contact Us",
    //   segment: "/wayabroadadmin/admin/ContactUs",
    //   icon: <HelpOutlineIcon />,
    //   description: "Manage Contact Us",
    //   system: "Contact Us Management Software", 
    //   roles: ["superAdmin", "branch"],
    // },
    {
      title: "Marketing",
      segment: "/wayabroadadmin/admin/Marketing",
      icon: <WorkOutlineIcon />,
      description: "Marketing Management",
      system: "Marketing Management System",
      roles: ["superAdmin"],
    },
    {
      title: "Income & Expense",
      segment: "/wayabroadadmin/admin/incomeexpense",
      icon: <CurrencyRupeeIcon />,
      description: "Income & Expense",
      system: "Income/Expense Management Software", 
      roles: ["superAdmin", "branch",  "staff"],
    },
    {
      title: "Branch",
      segment: "/wayabroadadmin/admin/CreateBranch",
      icon: <HubIcon />,
      description: "Create Branch",
      roles: ["superAdmin"],
    },
    // {
    //   title: "Staff",
    //   segment: "/wayabroadadmin/admin/CreateStaff",
    //   icon: <GroupIcon />,
    //   description: "Create Staff",
    //   roles: ["superAdmin"],
    // },
    {
      title: "Partner Details",
      segment: "/wayabroadadmin/admin/partner",
      icon: <HelpOutlineIcon />,
      description: "Partner Details",
      roles: ["superAdmin"],
    },
     {
      title: "Blog Management",
      segment: "/wayabroadadmin/admin/blog",
      icon: <ArticleIcon />,
      description: "Manage Blog Content",
      system: "Blog Management System",
      roles: ["superAdmin"],
    },
     {
      title: "Course Finder",
      segment: "/wayabroadadmin/admin/CourceFinder",
      icon: <SchoolIcon />,
      description: "Course Finder",
      roles: ["superAdmin","branch","staff"],
    },
     {
      title: "Courses",
      segment: "/wayabroadadmin/admin/courses/continent",
      icon: <MenuBookIcon />,
      description: "Manage course hierarchy",
      roles: ["superAdmin"],
      children: [
        { title: "Continents", segment: "/wayabroadadmin/admin/courses/continent" },
        { title: "Countries", segment: "/wayabroadadmin/admin/courses/country" },
        { title: "States", segment: "/wayabroadadmin/admin/courses/state" },
        { title: "Cities", segment: "/wayabroadadmin/admin/courses/city" },
        { title: "Universities", segment: "/wayabroadadmin/admin/courses/university" },
        { title: "Colleges", segment: "/wayabroadadmin/admin/courses/college" },
        { title: "Courses", segment: "/wayabroadadmin/admin/courses/course" },
      ],
    },
    {
      title: "Jobs Management",
      segment: "/wayabroadadmin/admin/jobs/dashboard",
      icon: <WorkOutlineIcon />,
      description: "Manage job postings and applications",
      roles: ["superAdmin", "branch"],
      children: [
        { title: "Dashboard", segment: "/wayabroadadmin/admin/jobs/dashboard", roles: ["superAdmin", "branch"] },
        { title: "Create Job", segment: "/wayabroadadmin/admin/jobs/create", roles: ["superAdmin"] },
        { title: "Job List", segment: "/wayabroadadmin/admin/jobs/list", roles: ["superAdmin", "branch"] },
        { title: "Job Applications", segment: "/wayabroadadmin/admin/jobs/applications", roles: ["superAdmin", "branch"] },
        { title: "Job Settings", segment: "/wayabroadadmin/admin/jobs/settings", roles: ["superAdmin"] },
      ],
    },
    {
      title: "Seminar Management",
      segment: "/wayabroadadmin/admin/seminars/dashboard",
      icon: <EventIcon />,
      description: "Manage seminars and registrations",
      roles: ["superAdmin", "branch", "staff"],
      children: [
        { title: "Dashboard", segment: "/wayabroadadmin/admin/seminars/dashboard", roles: ["superAdmin"] },
        { title: "Create Seminar", segment: "/wayabroadadmin/admin/seminars/create", roles: ["superAdmin"] },
        { title: "Seminar List", segment: "/wayabroadadmin/admin/seminars/list", roles: ["superAdmin", "branch", "staff"] },
        { title: "Registrations", segment: "/wayabroadadmin/admin/seminars/registrations", roles: ["superAdmin", "branch", "staff"] },
      ],
    },
    {
      title: "Plan Management",
      segment: "/wayabroadadmin/admin/plan-management",
      icon: <CardMembershipIcon />,
      description: "Manage paid plans and subscriptions",
      roles: ["superAdmin"],
    },
    {
      title: "Scholarship",
      segment: "/wayabroadadmin/admin/scholarship",
      icon: <SchoolIcon />,
      description: "Manage Scholarship",
      roles: ["superAdmin"],
    },
    {
      title: "Settings",
      segment: "/wayabroadadmin/admin/settings",
      icon: <SettingsIcon />,
      description: "System Settings",
      roles: ["superAdmin"],
    },
  ];