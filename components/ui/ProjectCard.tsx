import { Project } from "@/types";

interface ProjectCardProps {
  project: Project;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const sourceLabel = project.githubUrl?.includes("github.com")
    ? "GitHub"
    : "Source";

  return (
    <div className="border border-border rounded p-3 flex items-center justify-between gap-3">
      <h3 className="font-semibold text-primary text-sm">{project.title}</h3>
      <div className="flex gap-3 shrink-0">
        {project.liveUrl && (
          <a
            href={project.liveUrl}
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
