import { useState } from "react";
import { Search, UserMinus } from "lucide-react";
import { clubAPI } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { useClub } from "../contexts/ClubContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { Avatar, Empty, Field, LoadError, Notice, SkeletonRows } from "../ui";

const FIRST = 30;

export default function People() {
  useTitle("People");
  const { user } = useAuth();
  const { club } = useClub();
  const { toast, ask } = useFeedback();
  const [text, setText] = useState("");
  const [everyone, setEveryone] = useState(false);
  const { data, error, loading, reload } = useLoad(
    () => clubAPI.getMembers(club.uid).then((r) => r.data || []),
    club.uid
  );
  if (loading) return <SkeletonRows count={5} height={64} />;
  if (error) return <LoadError onRetry={reload} />;

  const isFounder = (m) => m.role?.toLowerCase() === "founder";
  const execs = data
    .filter((m) => m.type === "exec")
    .sort((a, b) => isFounder(b) - isFounder(a));
  const members = data
    .filter((m) => m.type !== "exec")
    .sort((a, b) => (a.user_name || "").localeCompare(b.user_name || ""));
  const mine = execs.find((m) => m.user_uid === user?.uid);
  const canManage = ["founder", "president"].includes(mine?.role?.toLowerCase());
  const query = text.trim().toLowerCase();
  const found = members.filter((m) => m.user_name?.toLowerCase().includes(query));
  const shown = everyone || query ? found : found.slice(0, FIRST);

  const remove = async (exec) => {
    const sure = await ask({
      title: `Remove ${exec.user_name} as an executive?`,
      text: "They stay in the club as a member but can no longer manage it.",
      yes: "Remove",
      danger: true,
    });
    if (!sure) return;
    try {
      await clubAPI.removeExec(club.uid, exec.user_uid);
      toast(`${exec.user_name} is now a member`);
      reload();
    } catch (err) {
      toast(problemText(err, "That didn't save. Try again."), "bad");
    }
  };

  return (
    <>
      <h1>People</h1>
      <div className="people-layout">
        <section>
          <h2>Executives</h2>
          <ul className="execs">
            {execs.map((m) => (
              <li key={m.user_uid}>
                <Avatar name={m.user_name} size={44} />
                <span>
                  <strong>{m.user_name}</strong>
                  <span className="muted role">{m.role}</span>
                </span>
                {canManage && !isFounder(m) && m !== mine && (
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => remove(m)}
                    aria-label={`Remove ${m.user_name} as an executive`}
                    title="Remove as an executive"
                  >
                    <UserMinus size={18} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canManage ? (
            <AddExec club={club} onAdded={reload} />
          ) : (
            <p className="muted">
              Only the founder and the president can add or remove executives.
            </p>
          )}
        </section>
        <section>
          <div className="section-head">
            <h2>
              {members.length} {members.length === 1 ? "member" : "members"}
            </h2>
            {members.length > 8 && (
              <div className="search">
                <Search size={18} aria-hidden="true" />
                <input
                  type="search"
                  className="input"
                  placeholder="Find a member"
                  aria-label="Find a member"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </div>
            )}
          </div>
          {!members.length && (
            <Empty title="No members yet">
              Students join from your club's page in the student app.
            </Empty>
          )}
          {members.length > 0 && !found.length && (
            <p className="muted">Nobody by that name.</p>
          )}
          <ul className="members">
            {shown.map((m) => (
              <li key={m.user_uid}>
                <Avatar name={m.user_name} size={34} />
                {m.user_name}
              </li>
            ))}
          </ul>
          {!query && members.length > FIRST && (
            <button type="button" className="btn" onClick={() => setEveryone(!everyone)}>
              {everyone ? "Show fewer" : `Show all ${members.length}`}
            </button>
          )}
        </section>
      </div>
    </>
  );
}

function AddExec({ club, onAdded }) {
  const { toast } = useFeedback();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const { data } = await clubAPI.addExec(club.uid, {
        email: email.trim(),
        role: role.trim(),
      });
      toast(`${data.user_name} can now help run ${club.name}`);
      setEmail("");
      setRole("");
      onAdded();
    } catch (err) {
      setError(
        err.response?.status === 404
          ? "Nobody has signed up with that email yet. Ask them to create an account first."
          : problemText(err, "That didn't save. Try again.")
      );
    }
    setSending(false);
  };

  return (
    <form className="form panel" onSubmit={submit}>
      <h3>Add an executive</h3>
      <Field id="exec-email" label="Their email">
        <input
          id="exec-email"
          type="email"
          className="input"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field id="exec-role" label="Role">
        <input
          id="exec-role"
          className="input"
          required
          placeholder="Treasurer"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        />
      </Field>
      <Notice>{error}</Notice>
      <button className="btn btn-main" disabled={sending}>
        {sending ? "Adding" : "Add executive"}
      </button>
    </form>
  );
}
