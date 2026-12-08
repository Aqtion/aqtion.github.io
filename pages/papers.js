import React, { useState } from "react"
import Head from "next/head"
import Link from "next/link"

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
    <p className="pub-authors">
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

  return (
    <article className="pub">
      <div className="pub-thumb">
        <img src={paper.image} alt={`${paper.title} teaser figure`} />
      </div>
      <div className="pub-body">
        <h3 className="pub-title">
          {paper.links["Project Page"] ? (
            <a href={paper.links["Project Page"]} target="_blank" rel="noreferrer">
              {paper.title}
            </a>
          ) : (
            paper.title
          )}
        </h3>
        <Authors authors={paper.authors} />
        <p className="pub-venue">
          <em>{paper.venue}</em>
          {paper.status && <span className="pub-status">{paper.status}</span>}
        </p>
        {paper.tldr && <p className="pub-tldr">{paper.tldr}</p>}
        <div className="pub-links">
          {Object.entries(paper.links).map(([label, href]) =>
            href ? (
              <a key={label} href={href} className="pub-link" target="_blank" rel="noreferrer">
                {label}
              </a>
            ) : (
              <span key={label} className="pub-link is-soon" title="Coming soon">
                {label} <small>(soon)</small>
              </span>
            )
          )}
          <button
            type="button"
            className="pub-link"
            aria-expanded={showBib}
            onClick={() => setShowBib((v) => !v)}
          >
            BibTeX
          </button>
        </div>
        {showBib && (
          <pre className="pub-bibtex">
            {paper.bibtex || "% BibTeX coming soon"}
          </pre>
        )}
      </div>
    </article>
  )
}

export default function Papers() {
  return (
    <section className="projects-page">
      <Head>
        <title>Keshav — Papers</title>
      </Head>

      <div className="projects-content">
        <Link
          href="/"
          className="nav-link"
          style={{ marginBottom: "12px", display: "inline-block" }}
        >
          ← Home
        </Link>
        <h2>Papers</h2>
        <p className="projects-intro">
          Research publications. <strong>Bold</strong> marks me.
        </p>

        <div className="pub-list">
          {papers.map((p) => (
            <Publication key={p.title} paper={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
