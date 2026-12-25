import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DevelopImage } from "@/components/develop-image";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { getProject, projects } from "@/content/projects";
import { primaryPhone, whatsappHref } from "@/content/site";
import "./project.css";

// Every project is prerendered from the list below, so there is no slow first visit
// for a loading shell to cover. This tells Next not to demand one.
export const instant = false;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return {
    title: project.locality ? `${project.title}, ${project.locality}` : project.title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: { images: [project.cover.src] },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const next = projects[(projects.indexOf(project) + 1) % projects.length];

  return (
    <main className="project" id="content">
      <div className="wrap">
        <Link className="project__back type-label" href="/#projects">
          Back to all projects
        </Link>

        <header className="project__head">
          <div className="project__intro">
            <h1 className="project__title type-display">{project.title}</h1>
            <p className="project__kind type-label">
              {project.locality ? `${project.kind}, ${project.locality}` : project.kind}
            </p>
            <p className="project__summary type-body-lg">{project.summary}</p>
            <h2 className="project__scope-title type-label">What we did</h2>
            <ul className="project__scope">
              {project.scope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="project__actions">
              <a className="btn btn--primary" href={`tel:${primaryPhone.tel}`}>
                <PhoneIcon />
                Call {primaryPhone.label}
              </a>
              <a className="btn btn--quiet" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                Message on WhatsApp
              </a>
            </div>
          </div>
          <div className="project__cover">
            <DevelopImage photo={project.cover} sizes="(min-width: 1024px) 42vw, 100vw" />
          </div>
        </header>

        {project.loop ? (
          <section className="project__film" aria-labelledby="project-film-title">
            <h2 className="project__section-title type-title" id="project-film-title">
              On site
            </h2>
            <video
              className="project__video"
              src={project.loop.src}
              poster={project.loop.poster}
              width={project.loop.width}
              height={project.loop.height}
              controls
              muted
              loop
              playsInline
              preload="none"
            />
          </section>
        ) : null}

        {project.photos.length > 0 ? (
          <section aria-labelledby="project-photos-title">
            <h2 className="project__section-title type-title" id="project-photos-title">
              Photographs
            </h2>
            <ul className="project__photos">
              {project.photos.map((photo) => (
                <li className="project__photo" key={photo.src}>
                  <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw" />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Link className="project__next" href={`/projects/${next.slug}`}>
          <span className="type-label">Next project</span>
          <span className="type-headline">{next.title}</span>
        </Link>
      </div>
    </main>
  );
}
