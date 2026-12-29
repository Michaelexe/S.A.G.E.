import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, Plus, X } from "lucide-react";
import { clubAPI, mediaAPI } from "../services/api";
import { useClub } from "../contexts/ClubContext";
import { useFeedback } from "../ui/feedback";
import { problemText, useLoad, useTitle } from "../lib/hooks";
import { Empty, Field, LoadError, Notice, SkeletonRows } from "../ui";
import ImageInput from "../components/ImageInput";

const back = (
  <Link to="/clubs" className="back">
    <ChevronLeft size={18} aria-hidden="true" />
    Clubs you run
  </Link>
);

export default function ClubEditor() {
  const { clubUid } = useParams();
  useTitle(clubUid ? "Edit club" : "Create a club");
  const { data, error, loading, reload } = useLoad(
    () => (clubUid ? clubAPI.get(clubUid).then((r) => r.data) : Promise.resolve({})),
    clubUid || "new"
  );
  if (loading) return <SkeletonRows count={3} height={120} />;
  if (error) {
    return (
      <>
        {back}
        {error.response?.status === 404 ? (
          <Empty title="We can't find that club">It may have been removed.</Empty>
        ) : (
          <LoadError onRetry={reload} />
        )}
      </>
    );
  }
  return <Editor clubUid={clubUid} saved={data} />;
}

function Editor({ clubUid, saved }) {
  const navigate = useNavigate();
  const { reloadClubs, chooseClub } = useClub();
  const { toast } = useFeedback();
  const [name, setName] = useState(saved.name || "");
  const [description, setDescription] = useState(saved.description || "");
  const [budget, setBudget] = useState(saved.budget || "");
  const [links, setLinks] = useState(() => {
    const all = Object.entries(saved.social_links || {});
    return all.length ? all : [["", ""]];
  });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const setLink = (row, side, value) =>
    setLinks(
      links.map((link, i) =>
        i === row ? link.map((v, s) => (s === side ? value : v)) : link
      )
    );

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = links.map((link) => link.map((v) => v.trim()));
    if (trimmed.some(([site, url]) => Boolean(site) !== Boolean(url))) {
      setError("Each link needs both a name and an address.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const social = Object.fromEntries(trimmed.filter(([site]) => site));
      const details = {
        name: name.trim(),
        description: description.trim() || null,
        social_links: Object.keys(social).length ? social : null,
      };
      if (clubUid) details.budget = Number(budget) || 0;
      if (file) details.icon_url = (await mediaAPI.upload(file, "logo")).data.url;
      if (clubUid) {
        await clubAPI.update(clubUid, details);
      } else {
        const { data } = await clubAPI.create(details);
        chooseClub(data.uid);
      }
      await reloadClubs();
      toast(clubUid ? "Changes saved" : `${details.name} is ready`);
      navigate(clubUid ? "/clubs" : "/dashboard");
    } catch (err) {
      setError(problemText(err, "The club didn't save. Try again."));
      setSending(false);
    }
  };

  return (
    <>
      {back}
      <h1>{clubUid ? "Edit club" : "Create a club"}</h1>
      {!clubUid && <p className="muted">You'll be its founder and can add executives next.</p>}
      <form className="form narrow" onSubmit={submit}>
        <Field id="name" label="Club name">
          <input
            id="name"
            className="input"
            required
            maxLength={255}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field id="description" label="What the club does">
          <textarea
            id="description"
            className="input"
            rows={4}
            placeholder="Students read this before they join"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <ImageInput
          id="icon"
          label="Club icon"
          hint="A square picture, 256 pixels or larger"
          saved={saved.icon_url}
          file={file}
          onFile={setFile}
        />
        <fieldset className="links">
          <legend>Links</legend>
          {links.map(([site, url], i) => (
            <div key={i} className="link-row">
              <input
                className="input"
                aria-label={`Link ${i + 1} name`}
                placeholder="Instagram"
                value={site}
                onChange={(e) => setLink(i, 0, e.target.value)}
              />
              <input
                className="input"
                type="url"
                aria-label={`Link ${i + 1} address`}
                placeholder="https://"
                value={url}
                onChange={(e) => setLink(i, 1, e.target.value)}
              />
              <button
                type="button"
                className="btn btn-quiet"
                aria-label={`Remove link ${i + 1}`}
                onClick={() =>
                  setLinks(links.length > 1 ? links.filter((_, n) => n !== i) : [["", ""]])
                }
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button type="button" className="btn" onClick={() => setLinks([...links, ["", ""]])}>
            <Plus size={18} aria-hidden="true" />
            Add another link
          </button>
        </fieldset>
        {clubUid && (
          <Field id="budget" label="Budget in dollars">
            <input
              id="budget"
              className="input"
              type="number"
              min="0"
              step="0.01"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </Field>
        )}
        <Notice>{error}</Notice>
        <div className="form-actions">
          <button className="btn btn-main" disabled={sending}>
            {sending ? "Saving" : clubUid ? "Save changes" : "Create club"}
          </button>
          <Link to="/clubs" className="btn">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
