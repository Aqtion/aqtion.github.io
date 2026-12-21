import React from "react"
import Head from "next/head"
import Sharks from "../components/Sharks"
import Papers from "../components/Papers"
import Projects from "../components/Projects"

export default function Home() {
  return (
    <section className="home-simple">
      <Head>
        <title>Keshav — Home</title>
      </Head>
      {/* One drawing behind everything: sky at the top, road and hills below.
          Made from a photo by scripts/pencil-from-photo.mjs. */}
      <img
        className="scene-image"
        src="/skyline.webp"
        width="2400"
        height="3200"
        alt="Coloured pencil drawing of a two-lane road winding over green hills under a wide sky"
      />
      <div className="sky">
      <Sharks />
      <div className="home-content">
        <header className="intro">
          <img src="/headshot.JPG" alt="Keshav Badrinath" className="headshot" />
          <div className="intro-text">
            <h1 className="name">Keshav Badrinath</h1>
            <p className="role">
              Computer Science at the University of Illinois, Urbana-Champaign
            </p>
            <p className="blurb">
              I'm an undergraduate student researcher at UIUC studying robot
              manipulation policy enhancement via world models and value estimation via generative flow matching policies
              under PhD student Shivansh Patel. I'm broadly interested in
              problems related to robotics, deep learning, and computer vision, but
              enjoy building anything and everything that I find interesting and
              worthwhile.
            </p>
            <div className="links">
              <a className="nav-link" href="mailto:keshavbadrinath06@gmail.com">
                Email
              </a>
              <a
                className="nav-link"
                href="https://github.com/Aqtion"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
              <a
                className="nav-link"
                href="https://linkedin.com/in/keshav-badrinath"
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn
              </a>
              <a
                className="nav-link"
                href="https://x.com/keshavbadrinath"
                target="_blank"
                rel="noreferrer"
              >
                X
              </a>
            </div>
          </div>
        </header>
        <Papers />
        <Projects />
      </div>
      </div>
      <div className="land" aria-hidden="true" />
    </section>
  )
}
