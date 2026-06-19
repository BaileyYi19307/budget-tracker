import { useEffect, useState } from "react";
import axios from "axios";
import "../styles/ProjectPortfolio.css";
import { useNavigate } from "react-router-dom";
import { API_URL } from "../config";


interface Project {
  id: number;
  name: string;
  customer: string;
  start_date: string;
  end_date: string | null;
  total_funding: number | null;
  cost_share_amount: number | null;
}

export default function ProjectPortfolioMockup() {
  const [projects, setProjects] = useState<Project[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchProjects() {
      try {
        const response = await axios.get(`${API_URL}/projects`);
        setProjects(response.data);
      } catch (error) {
        console.error("Failed to fetch projects", error);
      }
    }

    fetchProjects();
  }, []);

  const formatCurrency = (value: number | null) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value ?? 0);
  };

  function handleClick(projectId: number) {
    navigate(`/projects/${projectId}/manage`);
  }

  const today = new Date();

  const activeCount = projects.filter((project) => {
    if (!project.end_date) return true;
    return new Date(project.end_date) >= today;
  }).length;

  return (
    <div className="portfolio-page">
      <div className="portfolio-container">
        <div className="portfolio-header">
          <p className="portfolio-eyebrow">Rob's Dashboard</p>
          <h1>Project Overview</h1>
        </div>

        <div className="summary-row">
          <div className="summary-card">
            <div className="summary-label">Projects</div>
      
            <div className="summary-value">{projects.length}</div>
          </div>

          <div className="summary-card">
            <div className="summary-label">Active</div>
            <div className="summary-value">{activeCount}</div>
          </div>
        </div>

        <div className="table-card">
          <div className="table-card-header">
            <h2>Projects</h2>
             {/* Add a create project button here*/}
            <button onClick={() => navigate(`/projects/create`)}>Create Project</button>
          </div>

          <table className="projects-table">
            <thead>
              <tr>
                <th>Project</th>
                <th>Head Researcher</th>
                <th>Planned $</th>
                <th>Actual $</th>
                <th>Planned - Actual</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => {
                const planned = project.total_funding ?? 0;
                const actual = project.cost_share_amount ?? 0;
                const variance = planned - actual;
                const varianceClass =
                  variance >= 0 ? "variance-positive" : "variance-negative";

                return (
                  <tr onClick={() => handleClick(project.id)} key={project.id}>
                    <td>{project.name}</td>
                    <td>{project.customer}</td>
                    <td>{formatCurrency(planned)}</td>
                    <td>{formatCurrency(actual)}</td>
                    <td className={varianceClass}>{formatCurrency(variance)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}