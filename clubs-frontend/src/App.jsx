import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ClubProvider } from "./contexts/ClubContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { FeedbackProvider } from "./ui/feedback";
import { ClubNeeded, SignedIn, SignedOut } from "./components/Gates";
import Landing from "./pages/Landing";
import SignIn from "./pages/SignIn";
import Dashboard from "./pages/Dashboard";
import Events from "./pages/Events";
import EventEditor from "./pages/EventEditor";
import People from "./pages/People";
import Clubs from "./pages/Clubs";
import ClubEditor from "./pages/ClubEditor";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <ClubProvider>
            <FeedbackProvider>
              <Routes>
                <Route element={<SignedOut />}>
                  <Route path="/" element={<Landing />} />
                  <Route path="/login" element={<SignIn />} />
                  <Route path="/register" element={<SignIn creating />} />
                </Route>
                <Route element={<SignedIn />}>
                  <Route element={<ClubNeeded />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/events" element={<Events />} />
                    <Route path="/events/create" element={<EventEditor key="new" />} />
                    <Route path="/events/:eventUid/edit" element={<EventEditor />} />
                    <Route path="/people" element={<People />} />
                  </Route>
                  <Route path="/clubs" element={<Clubs />} />
                  <Route path="/clubs/create" element={<ClubEditor key="new" />} />
                  <Route path="/clubs/:clubUid/edit" element={<ClubEditor />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </FeedbackProvider>
          </ClubProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
