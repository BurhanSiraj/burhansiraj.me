import { Project } from "@/types";
import posthog from "posthog-js";

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const sourceLabel = project.githubUrl?.includes("github.com")
    ? "GitHub"
    : "Source";

  const trackLink = (destination: "live" | "source") => {
    posthog.capture("project_link_clicked", {
      project_id: project.id,
      destination,
    });
  };

  return (
    <div className="border border-border rounded p-3 flex items-center justify-between gap-3">
      <h3 className="font-semibold text-primary text-sm">{project.title}</h3>
      <div className="flex gap-3 shrink-0">
        {project.liveUrl && (
          <a
            href={project.liveUrl}
            onClick={() => trackLink("live")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-accent hover:underline"
          >
            Live
          </a>
        )}
        {project.githubUrl && (
          <a
            href={project.githubUrl}
            onClick={() => trackLink("source")}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-accent hover:underline"
          >
            {sourceLabel}
          </a>
        )}
      </div>
    </div>
  );
}
