import { Link, useNavigate } from "react-router-dom";
import { useTitle } from "../lib/hooks";
import GuestPage from "../components/GuestPage";
import FreeTimes from "../components/FreeTimes";

const STUDENT_APP = import.meta.env.VITE_STUDENT_URL || "https://sage-main.vercel.app";

export default function Landing() {
  useTitle("For executives");
  const navigate = useNavigate();
  return (
    <GuestPage>
      <section className="hero">
        <div>
          <h1>Plan club events for when students are free</h1>
          <p>
            Pick a quiet hour, publish the event and watch sign-ups come in. Your
            members and executives are kept in the same place.
          </p>
          <div className="form-actions">
            <Link to="/register" className="btn btn-main">
              Create account
            </Link>
            <Link to="/login" className="btn">
              Sign in
            </Link>
          </div>
          <p className="student-link">
            Looking for events? <a href={STUDENT_APP}>Open the student app</a>
          </p>
        </div>
        <FreeTimes start="" onPick={() => navigate("/register")} />
      </section>
    </GuestPage>
  );
}
