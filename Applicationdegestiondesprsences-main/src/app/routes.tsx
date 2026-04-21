import { createBrowserRouter } from "react-router";
import DashboardLayout from "./components/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import StudentsPage from "./pages/StudentsPage";
import TeachersPage from "./pages/TeachersPage";
import MajeursPage from "./pages/MajeursPage";
import ProgramsPage from "./pages/ProgramsPage";
import RoomsPage from "./pages/RoomsPage";
import CoursesPage from "./pages/CoursesPage";
import SessionsPage from "./pages/SessionsPage";
import AttendancePage from "./pages/AttendancePage";
import ReportsPage from "./pages/ReportsPage";
import RFIDSimulatorPage from "./pages/RFIDSimulatorPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    Component: LoginPage,
  },
  {
    path: "/",
    Component: DashboardLayout,
    children: [
      { index: true, Component: DashboardPage },
      { path: "students", Component: StudentsPage },
      { path: "teachers", Component: TeachersPage },
      { path: "majeurs", Component: MajeursPage },
      { path: "programs", Component: ProgramsPage },
      { path: "rooms", Component: RoomsPage },
      { path: "courses", Component: CoursesPage },
      { path: "sessions", Component: SessionsPage },
      { path: "attendance", Component: AttendancePage },
      { path: "reports", Component: ReportsPage },
      { path: "rfid-simulator", Component: RFIDSimulatorPage },
    ],
  },
]);
