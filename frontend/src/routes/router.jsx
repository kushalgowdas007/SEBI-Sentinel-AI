import Dashboard from "@/components/dashboard/Dashboard";
import AnalyticsPage from "@/pages/AnalyticsPage";
import EmailScannerPage from "@/pages/EmailScannerPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ReportsPage from "@/pages/ReportsPage";
import SettingsPage from "@/pages/SettingsPage";
import UploadPage from "@/pages/UploadPage";
import URLScannerPage from "@/pages/URLScannerPage";

export const routes = [
  {
    path: "/dashboard",
    exact: true,
    component: Dashboard,
  },
  {
    path: "/upload",
    exact: true,
    component: UploadPage,
  },
  {
    path: "/image-scanner",
    exact: true,
    component: UploadPage,
  },
  {
    path: "/url-scanner",
    exact: true,
    component: URLScannerPage,
  },
  {
    path: "/email-scanner",
    exact: true,
    component: EmailScannerPage,
  },
  {
    path: "/reports",
    exact: true,
    component: ReportsPage,
  },
  {
    path: "/analytics",
    exact: true,
    component: AnalyticsPage,
  },
  {
    path: "/login",
    exact: true,
    component: LoginPage,
  },
  {
    path: "/settings",
    exact: true,
    component: SettingsPage,
  },
  {
    path: "*",
    component: NotFoundPage,
  },
];
