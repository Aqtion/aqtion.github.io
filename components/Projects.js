import React from "react"

const projects = [
  {
    title: "Performative",
    winnerLabel: "Winner @ NVIDIA x HuggingFace x Seeed Embodied AI Hackathon",
    description:
      "A robot that autonomously makes matcha using finetuned NVIDIA GR00T-N1.5 VLA for bimanual manipulation and Jetson Thor for low latency inference.",
    image: "/projects/matcha-bot.png",
    link: "https://www.hackster.io/sigrobotics/matcha-bot-sigrobotics-embodied-ai-hackathon-1st-place-f0e520",
  },
  {
    title: "Synapse",
    winnerLabel: "Winner @ HackIllinois 2026 & Best Use of Cloudflare",
    description:
      "The most complete, scalable UI/UX feedback loop for developers. Turns user emotions, clicks, intent and direct, unfiltered feedback into automatic PRs.",
    image: "/projects/synapse.png",
    link: "https://devpost.com/software/synapse-dx7hcr",
  },
  {
    title: "Photon",
    description:
      "Low-cost, effective handheld scanner-style gun that uses near-IR LEDs and lens filter to isolate and create depth mapping of veins. Built at MakeMIT.",
    image: "/projects/photon.png",
    link: "https://devpost.com/software/photon-hnrbsq",
  },
  {
    title: "InvenTeam",
    description:
      "Led software on a patented device for referee communication to deaf athletes during sports games. Worked on this for all of high school, learned a lot about embedded programming, PCB design, and building robust firmware. Presented @ Lemelson-MIT Eurekafest.",
    image: "/projects/inventeam1.png",
    link: "https://lemelson.mit.edu/teams/quarry-lane-school-inventeam",
  },
]

export default function Projects() {
  return (
    <section id="projects" className="home-section">
      <h2>Projects</h2>
      <div className="entry-list">
        {projects.map((project) => (
          <article key={project.title} className="entry">
            <a
              className="entry-thumb"
              href={project.link}
              target="_blank"
              rel="noreferrer"
              tabIndex={-1}
              aria-hidden="true"
            >
              <img src={project.image} alt="" />
            </a>
            <div className="entry-body">
              <h3 className="entry-title">
                <a href={project.link} target="_blank" rel="noreferrer">
                  {project.title}
                </a>
              </h3>
              {project.winnerLabel && (
                <p className="entry-venue">
                  <span className="winner-badge">{project.winnerLabel}</span>
                </p>
              )}
              <p className="entry-text">{project.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
