import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProjectItem } from '../types';
import { isSafeUrl } from '../lib/constants';

interface ProjectsCarouselProps {
  projects: ProjectItem[];
  onOpenProject: (project: ProjectItem) => void;
}

export const ProjectsCarousel: React.FC<ProjectsCarouselProps> = ({
  projects,
  onOpenProject,
}) => {
  const [page, setPage] = useState(0);

  const publishedProjects = projects.filter((p) => p.visibility);
  const pageSize = 4; // 2x2 = 4 works displayed together on one page
  const totalPages = Math.max(1, Math.ceil(publishedProjects.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visibleProjects = publishedProjects.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <section id="projects" className="scroll-mt-20 px-4 sm:px-6 lg:px-10 py-16 lg:py-24 bg-[#1B1410] text-[#FBF8F3]">
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-[#C59B43] mb-2">Already Made Projects · 2×2 Showcase</p>
            <h2
              className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#FBF8F3]"
              style={{ textWrap: 'balance' }}
            >
              Already Made Projects.
            </h2>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                aria-label="Previous 4 projects"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={safePage === 0}
                className="w-11 h-11 rounded-full border border-[#FBF8F3]/20 bg-[#281E18] text-[#FBF8F3] flex items-center justify-center hover:border-[#C59B43] hover:text-[#C59B43] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-xs font-mono-tabular text-[#FBF8F3]/75">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next 4 projects"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={safePage >= totalPages - 1}
                className="w-11 h-11 rounded-full border border-[#FBF8F3]/20 bg-[#281E18] text-[#FBF8F3] flex items-center justify-center hover:border-[#C59B43] hover:text-[#C59B43] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* 2x2 Grid showing 4 Already Made Projects: Photo + Short Name + Price only; tap opens full detail page */}
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {visibleProjects.map((project) => {
            const cover = project.images[0] && isSafeUrl(project.images[0]) ? project.images[0] : '';
            const priceText =
              project.showExpenditure && project.expenditure ? project.expenditure : 'View Quote';
            return (
              <button
                key={project.projectId}
                type="button"
                onClick={() => onOpenProject(project)}
                className="rounded-2xl overflow-hidden bg-[#281E18] border border-[#FBF8F3]/14 text-left flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C59B43] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#C59B43]"
              >
                <div className="w-full aspect-[4/3] bg-[#140F0C] overflow-hidden">
                  {cover ? (
                    <img
                      src={cover}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#C59B43] font-display text-lg sm:text-2xl p-4 sm:p-6 text-center">
                      {project.title}
                    </div>
                  )}
                </div>

                <div className="w-full p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3">
                  <h3 className="font-display text-sm sm:text-xl font-medium text-[#FBF8F3] leading-snug">
                    {project.title}
                  </h3>
                  <span className="font-mono-tabular text-xs sm:text-sm font-bold text-[#C59B43] shrink-0">
                    {priceText}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
