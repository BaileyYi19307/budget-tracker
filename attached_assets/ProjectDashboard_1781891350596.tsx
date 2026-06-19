import { useEffect, useState } from "react";
import axios from "axios";
import '../styles/ProjectDashboard.css';
import { useParams } from "react-router-dom";
import { isNull } from "node:util";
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
  description:string|null;
}

export default function ProjectDashboard() {
    const {project_id}= useParams();
    const navigate = useNavigate();
    const [project,setProject]=useState<Project|null>(null);

    useEffect(()=>{
        async function getProject(){
            try{
                const response = await axios.get(`${API_URL}/projects/${project_id}`);
                console.log(response.data);
                setProject(response.data);
            }
            catch(error){
                console.log(error);
            }
        }
        getProject();

    },[project_id])

    //set project
    //useffect
    


    //fetch the individual project 
     


return (
  <div className="project-dashboard">

    <h1>Project Overview + Planning Station for Project: {project?.name} </h1>

    <div className="project-details">

      <div className="field-row">
        <label>Name:</label>
        <span>{project?.name}</span>
      </div>

      <div className="field-row">
        <label>Customer:</label>
        <span> {project?.customer}</span>
      </div>

      <div className="field-row">
        <label>Start:</label>
        <input type="date"  value={project?.start_date || ""} readOnly />

        <label>End:</label>
        <input type="date" value={project?.end_date || ""} readOnly/>
      </div>

      <div className="field-row">
        <label>Total Funding:</label>
        <input type="text" value={project?.total_funding || ""} readOnly/>

        <label>Cost Share:</label>
        <input type="text" value={project?.cost_share_amount || ""}readOnly/>
      </div>

      <div className="field-row description-row">
        <label>Description:</label>
        <textarea
          rows={3}
          value={project?.description||"No description yet"}
          readOnly
        />
      </div>



    </div>

    <div>
      <button onClick={()=>navigate(`/projects/${project_id}/labour-planning`)}>Labour Planning</button>
      <button onClick={()=>navigate(`/projects/${project_id}/equipment-planning`)}>Equipment Planning</button>
      <button onClick={()=>navigate(`/projects/${project_id}/travel-planning`)}>Travel Planning</button>

    </div>

  </div>
);
}
