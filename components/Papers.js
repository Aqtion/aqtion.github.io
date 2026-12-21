import React, { useState } from "react"

const ME = "Keshav Badrinath"

// Links left as null render as greyed-out "coming soon" pills.
// Fill them in (and the BibTeX) once they're public.
const papers = [
  {
    title:
      "Video Generation Models Are Implicit Value Estimators for Robot Manipulation",
    authors: [
      ME,
      "Shivansh Patel",
      "Tongmiao Xu",
      "Svetlana Lazebnik",
      "Unnat Jain",
    ],
    venue: "CVPR 2027",
    status: "Under review",
    image: "/papers/vig-teaser.jpg",
    tldr:
      "Value from Instruction Gain (VIG): a text-and-image-to-video model yields a dense task-progress value with no value head or progress labels, by measuring how much the instruction reduces its learned velocity field's prediction error.",
    links: {
      "Project Page": "https://vig-robot.github.io/",
      Paper: null,
      arXiv: null,
      Code: null,
      Video: null,
    },
    bibtex: null,
  },
]

function Authors({ authors }) {
  return (
    <p className="entry-authors">
      {authors.map((a, i) => (
        <React.Fragment key={i}>
          {a.replace("*", "") === ME ? <strong>{a}</strong> : a}
          {i < authors.length - 1 && ", "}
        </React.Fragment>
      ))}
    </p>
  )
}

function Publication({ paper }) {
  const [showBib, setShowBib] = useState(false)
  const page = paper.links["Project Page"]
  const thumb = <img src={paper.image} alt={`${paper.title} teaser figure`} />

  return (
    <article className="entry entry-paper">
      <div className="entry-thumb is-figure">
        {page ? (
          <a href={page} target="_blank" rel="noreferrer">
            {thumb}
          </a>
        ) : (
          thumb
        )}
      </div>
      <div className="entry-body">
        <h3 className="entry-title">
          {page ? (
            <a href={page} target="_blank" rel="noreferrer">
              {paper.title}
            </a>
          ) : (
            paper.title
          )}
        </h3>
        <Authors authors={paper.authors} />
        <p className="entry-venue">
          <em>{paper.venue}</em>
          {paper.status && <span className="pub-status">{paper.status}</span>}
        </p>
        <p className="entry-links">
          {Object.entries(paper.links).map(([label, href]) => (
            <React.Fragment key={label}>
              {href ? (
                <a href={href} target="_blank" rel="noreferrer">
                  {label}
                </a>
              ) : (
                <span className="is-soon" title="Coming soon">
                  {label} (soon)
                </span>
              )}
              <span className="sep" aria-hidden="true">/</span>
            </React.Fragment>
          ))}
          <button type="button" aria-expanded={showBib} onClick={() => setShowBib((v) => !v)}>
            BibTeX
          </button>
        </p>
        {paper.tldr && <p className="entry-text">{paper.tldr}</p>}
        {showBib && <pre className="pub-bibtex">{paper.bibtex || "% BibTeX coming soon"}</pre>}
      </div>
    </article>
  )
}

export default function Papers() {
  return (
    <section id="papers" className="home-section">
      <h2>Papers</h2>
      <div className="entry-list">
        {papers.map((p) => (
          <Publication key={p.title} paper={p} />
        ))}
      </div>
    </section>
  )
}
