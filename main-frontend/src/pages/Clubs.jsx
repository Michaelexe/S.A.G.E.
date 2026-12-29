import { useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { clubAPI } from "../services/api";
import { useLoad, useTitle } from "../lib/hooks";
import { Avatar, Empty, LoadError, SkeletonRows } from "../ui";

export default function Clubs() {
  useTitle("Clubs");
  const { data, error, loading, reload } = useLoad(
    () => clubAPI.getAll().then((r) => r.data || []),
    "clubs"
  );
  const [text, setText] = useState("");
  const query = text.trim().toLowerCase();
  const shown = (data || [])
    .filter((c) =>
      [c.name, c.description].some((f) => f?.toLowerCase().includes(query))
    )
    .sort(
      (a, b) =>
        Number(b.is_member || 0) - Number(a.is_member || 0) ||
        a.name.localeCompare(b.name)
    );

  return (
    <>
      <div className="page-head">
        <h1>Clubs</h1>
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            className="input"
            placeholder="Search clubs"
            aria-label="Search clubs"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
      </div>
      {loading && <SkeletonRows count={6} height={96} />}
      {error && <LoadError onRetry={reload} />}
      {data && !shown.length && (
        <Empty title={query ? "No club matches" : "No clubs yet"}>
          {query
            ? "Try a shorter word."
            : "Clubs show here once an executive creates them."}
        </Empty>
      )}
      <ul className="club-list">
        {shown.map((club) => (
          <li key={club.uid} className="club-row">
            <Avatar name={club.name} src={club.icon_url} size={60} square />
            <div>
              <h2>
                <Link to={`/club/${club.uid}`}>{club.name}</Link>
              </h2>
              {club.description && <p>{club.description}</p>}
              <div className="facts">
                <span>
                  {club.member_count === 1
                    ? "1 member"
                    : `${club.member_count ?? 0} members`}
                </span>
                {club.is_member && <span className="tag tag-good">Joined</span>}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
