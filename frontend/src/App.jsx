import { Redirect, Route, Switch } from "react-router-dom";

import Dashboard from "@/components/dashboard/Dashboard";
import { AppShell } from "@/components/layout/AppShell";
import AnalyticsPage from "@/pages/AnalyticsPage";
import EmailScannerPage from "@/pages/EmailScannerPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import ReportsPage from "@/pages/ReportsPage";
import SettingsPage from "@/pages/SettingsPage";
import UploadPage from "@/pages/UploadPage";
import URLScannerPage from "@/pages/URLScannerPage";

export default function App() {
  return (
    <AppShell>
      <Switch>
        <Route exact path="/">
          <Redirect to="/dashboard" />
        </Route>
        <Route exact path="/dashboard" component={Dashboard} />
        <Route exact path="/upload" component={UploadPage} />
        <Route exact path="/image-scanner" component={UploadPage} />
        <Route exact path="/url-scanner" component={URLScannerPage} />
        <Route exact path="/email-scanner" component={EmailScannerPage} />
        <Route exact path="/reports" component={ReportsPage} />
        <Route exact path="/analytics" component={AnalyticsPage} />
        <Route exact path="/login" component={LoginPage} />
        <Route exact path="/settings" component={SettingsPage} />
        <Route component={NotFoundPage} />
      </Switch>
    </AppShell>
  );
}
