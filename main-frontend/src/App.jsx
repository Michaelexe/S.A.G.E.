import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { FeedbackProvider } from "./ui/feedback";
import Shell from "./components/Shell";
import { SignedIn, SignedOut } from "./components/Gates";
import Landing from "./pages/Landing";
import SignIn from "./pages/SignIn";
import Events from "./pages/Events";
import Clubs from "./pages/Clubs";
import ClubView from "./pages/ClubView";
import EventView from "./pages/EventView";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FeedbackProvider>
            <Routes>
              <Route element={<Shell />}>
                <Route element={<SignedOut />}>
                  <Route path="/" element={<Landing />} />
                  <Route path="/login" element={<SignIn />} />
                  <Route path="/register" element={<SignIn creating />} />
                </Route>
                <Route element={<SignedIn />}>
                  <Route path="/home" element={<Events />} />
                  <Route path="/clubs" element={<Clubs />} />
                  <Route path="/club/:clubUid" element={<ClubView />} />
                  <Route path="/event/:eventUid" element={<EventView />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </FeedbackProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
