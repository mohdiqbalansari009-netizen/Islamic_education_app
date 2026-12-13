import { useCallback, useEffect, useState } from 'react';
import { SavedProject } from '../types';

const PROJECTS_STORAGE_KEY = 'super_youtube_studio_projects_v1';

function loadProjects(): SavedProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedProject[]) : [];
  } catch {
    return [];
  }
}

export function useStudioProjects() {
  const [projects, setProjects] = useState<SavedProject[]>(loadProjects);

  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota errors
    }
  }, [projects]);

  const saveProject = useCallback(
    (entry: Omit<SavedProject, 'id' | 'createdAt'>) => {
      const next: SavedProject = {
        ...entry,
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
      };
      setProjects((prev) => [next, ...prev].slice(0, 40));
      return next.id;
    },
    []
  );

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearProjects = useCallback(() => {
    setProjects([]);
  }, []);

  return {
    projects,
    saveProject,
    deleteProject,
    clearProjects,
  };
}
