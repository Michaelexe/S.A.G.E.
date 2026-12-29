import { useState } from "react";
import { Link } from "react-router-dom";
import { Copy, Pencil, Plus } from "lucide-react";
import { clubAPI } from "../services/api";
import { useClub } from "../contexts/ClubContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useTitle } from "../lib/hooks";
import { Avatar, Empty, LoadError, Notice, SkeletonRows } from "../ui";

const money = (amount) =>
  Number(amount || 0).toLocaleString("en-CA", { style: "currency", currency: "CAD" });

export default function Clubs() {
  useTitle("Clubs");
  const { club: current, clubs, error, loading, chooseClub, reloadClubs } = useClub();
  const { toast } = useFeedback();

  const copy = async (club) => {
    try {
      await navigator.clipboard.writeText(club.uid);
      toast(`Copied the ID for ${club.name}`);
    } catch {
      toast(`The ID is ${club.uid}`);
    }
  };

  return (
    <>
      <header className="page-head">
        <h1>Clubs you run</h1>
        <Link to="/clubs/create" className="btn btn-main">
          <Plus size={18} aria-hidden="true" />
          Create a club
        </Link>
      </header>
      {loading && <SkeletonRows count={2} height={100} />}
      {error && <LoadError onRetry={reloadClubs} />}
      {clubs && !clubs.length && (
        <Empty title="None yet">
          Create a club, or ask a founder to add you as an executive of theirs.
        </Empty>
      )}
      <ul>
        {clubs?.map((club) => (
          <li key={club.uid} className="club-row">
            <Avatar name={club.name} src={club.icon_url} size={60} square />
            <div>
              <h2>
                {club.name}
                {club.uid === current?.uid && (
                  <span className="tag tag-good">Working on this</span>
                )}
              </h2>
              <p className="facts">
                <span>{club.role && club.role[0].toUpperCase() + club.role.slice(1)}</span>
                <span>Budget {money(club.budget)}</span>
              </p>
            </div>
            <div className="row-actions">
              {club.uid !== current?.uid && (
                <button type="button" className="btn" onClick={() => chooseClub(club.uid)}>
                  Switch to this
                </button>
              )}
              <button type="button" className="btn btn-quiet" onClick={() => copy(club)}>
                <Copy size={17} aria-hidden="true" />
                Copy ID
              </button>
              <Link to={`/clubs/${club.uid}/edit`} className="btn">
                <Pencil size={17} aria-hidden="true" />
                Edit
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <Lookup />
    </>
  );
}

function Lookup() {
  const [uid, setUid] = useState("");
  const [found, setFound] = useState(null);
  const [error, setError] = useState("");
  const [looking, setLooking] = useState(false);

  const look = async (e) => {
    e.preventDefault();
    setError("");
    setFound(null);
    setLooking(true);
    try {
      const id = encodeURIComponent(uid.trim());
      const [club, members] = await Promise.all([clubAPI.get(id), clubAPI.getMembers(id)]);
      setFound({ ...club.data, members: members.data });
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "No club has that ID. Check that you copied all of it."
          : problemText(err, "That didn't load. Try again.")
      );
    }
    setLooking(false);
  };
  const execs = found?.members.filter((m) => m.type === "exec") || [];

  return (
    <section className="lookup">
      <h2>Look up another club</h2>
      <form onSubmit={look}>
        <input
          className="input"
          aria-label="Club ID"
          placeholder="Paste a club ID"
          required
          value={uid}
          onChange={(e) => setUid(e.target.value)}
        />
        <button className="btn" disabled={looking}>
          {looking ? "Looking" : "Look up"}
        </button>
      </form>
      <Notice>{error}</Notice>
      {found && (
        <div className="panel" role="status">
          <h3>{found.name}</h3>
          {found.description && <p>{found.description}</p>}
          <p className="muted">
            {found.members.length} people.{" "}
            {execs.length > 0 &&
              `Run by ${execs.map((m) => `${m.user_name} (${m.role})`).join(", ")}.`}
          </p>
        </div>
      )}
    </section>
  );
}
