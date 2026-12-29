import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { eventAPI, mediaAPI } from "../services/api";
import { useClub } from "../contexts/ClubContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { Empty, Field, LoadError, Notice, SkeletonRows } from "../ui";
import FreeTimes from "../components/FreeTimes";
import ImageInput from "../components/ImageInput";

const BLANK = {
  name: "",
  type: "in-person",
  status: "scheduled",
  start: "",
  end: "",
  location: "",
  limit: "",
  description: "",
};
const STATUSES = {
  scheduled: "Scheduled",
  ongoing: "On now",
  completed: "Finished",
  cancelled: "Cancelled",
};

const back = (
  <Link to="/events" className="back">
    <ChevronLeft size={18} aria-hidden="true" />
    All events
  </Link>
);

export default function EventEditor() {
  const { eventUid } = useParams();
  useTitle(eventUid ? "Edit event" : "New event");
  const { data, error, loading, reload } = useLoad(
    () => (eventUid ? eventAPI.get(eventUid).then((r) => r.data) : Promise.resolve({})),
    eventUid || "new"
  );

  if (loading) return <SkeletonRows count={3} height={140} />;
  if (error) {
    return (
      <>
        {back}
        {error.response?.status === 404 ? (
          <Empty title="That event is gone">It may have been deleted.</Empty>
        ) : (
          <LoadError onRetry={reload} />
        )}
      </>
    );
  }
  const status = data.saved_status || data.status;
  const saved = eventUid
    ? {
        name: data.name,
        type: data.type,
        status: STATUSES[status] ? status : "scheduled",
        start: data.start_datetime?.slice(0, 16) || "",
        end: data.end_datetime?.slice(0, 16) || "",
        location: data.location || "",
        limit: data.limit || "",
        description: data.description || "",
      }
    : BLANK;
  return <Editor eventUid={eventUid} saved={saved} banner={data.banner_url} />;
}

const twoDigits = (n) => String(n).padStart(2, "0");
const local = (d) =>
  `${d.getFullYear()}-${twoDigits(d.getMonth() + 1)}-${twoDigits(d.getDate())}T${twoDigits(
    d.getHours()
  )}:${twoDigits(d.getMinutes())}`;

function Editor({ eventUid, saved, banner }) {
  const navigate = useNavigate();
  const { club } = useClub();
  const { toast } = useFeedback();
  const [form, setForm] = useState(saved);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const bind = (id) => ({
    id,
    className: "input",
    value: form[id],
    onChange: (e) => setForm({ ...form, [id]: e.target.value }),
  });

  // Moving the start keeps the event the same length.
  const setStart = (start) => {
    const old = Date.parse(form.end) - Date.parse(form.start);
    const length = old > 0 ? old : 2 * 3600000;
    const end = Date.parse(start) ? local(new Date(Date.parse(start) + length)) : form.end;
    setForm({ ...form, start, end });
  };

  const backwards = form.start && form.end && form.end <= form.start;

  const submit = async (e) => {
    e.preventDefault();
    if (backwards) {
      document.getElementById("end").focus();
      return;
    }
    setError("");
    setSending(true);
    try {
      const details = {
        name: form.name.trim(),
        type: form.type,
        status: form.status,
        start_datetime: form.start,
        end_datetime: form.end || null,
        location: form.location.trim() || null,
        limit: form.limit ? Number(form.limit) : null,
        description: form.description.trim() || null,
      };
      if (file) details.banner_url = (await mediaAPI.upload(file, "banner")).data.url;
      if (eventUid) await eventAPI.update(eventUid, details);
      else await eventAPI.create({ ...details, club_uid: club.uid });
      toast(eventUid ? "Changes saved" : `${details.name} is live for students`);
      navigate("/events");
    } catch (err) {
      setError(problemText(err, "The event didn't save. Try again."));
      setSending(false);
    }
  };

  return (
    <>
      {back}
      <h1>{eventUid ? "Edit event" : "New event"}</h1>
      <div className="editor">
        <form className="form" onSubmit={submit}>
          <Field id="name" label="Event name">
            <input {...bind("name")} required maxLength={255} placeholder="Robot Rumble" />
          </Field>
          <div className="form-pair">
            <Field id="start" label="Starts">
              <input
                {...bind("start")}
                type="datetime-local"
                required
                onChange={(e) => setStart(e.target.value)}
              />
            </Field>
            <Field
              id="end"
              label="Ends"
              problem={backwards ? "Pick a time after the start." : ""}
            >
              <input
                {...bind("end")}
                type="datetime-local"
                aria-invalid={Boolean(backwards)}
                aria-describedby={backwards ? "end-problem" : undefined}
              />
            </Field>
          </div>
          <div className="form-pair">
            <Field id="type" label="How people attend">
              <select {...bind("type")}>
                <option value="in-person">In person</option>
                <option value="online">Online</option>
              </select>
            </Field>
            <Field id="location" label={form.type === "online" ? "Where online" : "Place"}>
              <input
                {...bind("location")}
                maxLength={255}
                placeholder={form.type === "online" ? "Zoom" : "Building A, Room 101"}
              />
            </Field>
          </div>
          <div className="form-pair">
            <Field id="limit" label="Number of spots">
              <input {...bind("limit")} type="number" min="1" placeholder="No limit" />
            </Field>
            <Field id="status" label="Status">
              <select {...bind("status")}>
                {Object.entries(STATUSES).map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field id="description" label="What to expect">
            <textarea
              {...bind("description")}
              rows={5}
              placeholder="What happens, who it's for and what to bring"
            />
          </Field>
          <ImageInput
            id="banner"
            label="Banner"
            hint="Wide pictures work best, around 1200 by 520"
            saved={banner}
            file={file}
            onFile={setFile}
            wide
          />
          <Notice>{error}</Notice>
          <div className="form-actions">
            <button className="btn btn-main" disabled={sending}>
              {sending ? "Saving" : eventUid ? "Save changes" : "Create event"}
            </button>
            <Link to="/events" className="btn">
              Cancel
            </Link>
          </div>
        </form>
        <FreeTimes start={form.start} onPick={setStart} />
      </div>
    </>
  );
}
