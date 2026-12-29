import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { eventAPI } from "../services/api";
import { useClub } from "../contexts/ClubContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { splitEvents } from "../lib/events";
import { Empty, LoadError, SkeletonRows } from "../ui";
import EventRow from "../components/EventRow";

export default function Events() {
  useTitle("Events");
  const { club } = useClub();
  const { toast, ask } = useFeedback();
  const [view, setView] = useState("coming");
  const { data, error, loading, reload, setData } = useLoad(
    () => eventAPI.getClubEvents(club.uid).then((r) => r.data),
    club.uid
  );
  const groups = splitEvents(data || []);
  const shown = groups[view];

  const remove = async (event) => {
    const count = event.participant_count;
    const sure = await ask({
      title: `Delete ${event.name}?`,
      text: count
        ? `${count} ${count === 1 ? "person has" : "people have"} signed up. This removes the event, their spots and the discussion for good. To let people know instead, edit it and set the status to Cancelled.`
        : "This removes the event and its discussion for good.",
      yes: "Delete event",
      no: "Keep it",
      danger: true,
    });
    if (!sure) return;
    try {
      await eventAPI.delete(event.uid);
      setData((all) => all.filter((e) => e.uid !== event.uid));
      toast(`${event.name} was deleted`);
    } catch (err) {
      toast(problemText(err, "It wasn't deleted. Try again."), "bad");
    }
  };

  return (
    <>
      <header className="page-head">
        <h1>Events</h1>
        <Link to="/events/create" className="btn btn-main">
          <Plus size={18} aria-hidden="true" />
          New event
        </Link>
      </header>
      <div className="segments" role="group" aria-label="Which events">
        {[
          ["coming", "Coming up"],
          ["past", "Past"],
        ].map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => setView(key)}
          >
            {name}
            {data ? ` (${groups[key].length})` : ""}
          </button>
        ))}
      </div>
      {loading && <SkeletonRows count={5} height={84} />}
      {error && <LoadError onRetry={reload} />}
      {data && !shown.length && (
        <Empty
          title={view === "past" ? "No past events yet" : "Nothing planned yet"}
          action={
            view === "coming" && (
              <Link to="/events/create" className="btn btn-main">
                Plan an event
              </Link>
            )
          }
        >
          {view === "past"
            ? "Events move here once they finish."
            : `Add the next event for ${club.name}. The planner shows when students are free.`}
        </Empty>
      )}
      <ul>
        {shown.map((event) => (
          <EventRow key={event.uid} event={event}>
            <div className="row-actions">
              <Link
                to={`/events/${event.uid}/edit`}
                className="btn btn-quiet"
                aria-label={`Edit ${event.name}`}
                title="Edit"
              >
                <Pencil size={18} aria-hidden="true" />
              </Link>
              <button
                type="button"
                className="btn btn-quiet"
                aria-label={`Delete ${event.name}`}
                title="Delete"
                onClick={() => remove(event)}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </div>
          </EventRow>
        ))}
      </ul>
    </>
  );
}
