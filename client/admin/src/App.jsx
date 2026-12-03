// Two routes: the login page, and everything behind it.
//
// The app is mounted under the /admin basename (see main.jsx), so:
//   /admin        -> dashboard home, or the login page if there is no session
//   /admin/orders -> orders tab, and so on
//   /admin/login  -> login page, or straight to the dashboard if there is one

import { Route, Routes } from "react-router-dom";

import Login from "./page/Login";
import Dashboard from "./page/Dashboard";
import ProtectedRoute from "./auth/ProtectedRoute";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route
          path="/*"
          element={
            <main className="main-layout--admin-dashboard">
              <Dashboard />
            </main>
          }
        />
      </Route>
    </Routes>
  );
}

export default App;
