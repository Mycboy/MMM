import { useCallback, useEffect, useState } from 'react';
import {
  STORAGE_KEY,
  createProject as createProjectRecord,
  deleteProject as deleteProjectRecord,
  getProjects,
  updateProject as updateProjectRecord,
} from '../services/projectService';

export function useProjects() {
  const [projects, setProjects] = useState(() => getProjects());

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        setProjects(getProjects());
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const createProject = useCallback((projectInput) => {
    const { project, projects: nextProjects } = createProjectRecord(projectInput);
    setProjects(nextProjects);
    return project;
  }, []);

  const updateProject = useCallback((id, updates) => {
    const { project, projects: nextProjects } = updateProjectRecord(id, updates);
    setProjects(nextProjects);
    return project;
  }, []);

  const deleteProject = useCallback((id) => {
    const nextProjects = deleteProjectRecord(id);
    setProjects(nextProjects);
  }, []);

  return {
    projects,
    createProject,
    updateProject,
    deleteProject,
  };
}
