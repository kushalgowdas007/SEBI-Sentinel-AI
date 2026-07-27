import { Redirect, Route, Switch } from "react-router-dom";

import Dashboard from "@/components/dashboard/Dashboard";

export default function App() {
  return (
    <main className="min-h-screen bg-[#090d14] text-slate-100 antialiased">
      <Switch>
        <Route exact path="/" component={Dashboard} />
        <Route exact path="/dashboard" component={Dashboard} />
        <Redirect to="/" />
      </Switch>
    </main>
  );
}
