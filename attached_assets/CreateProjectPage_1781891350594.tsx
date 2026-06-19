import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

import { API_URL } from "../config";

const inputStyle = {
  padding: "10px",
  border: "1px solid #ccc",
  borderRadius: "4px",
  fontSize: "14px",
  outline: "none",
  width: "100%",
  boxSizing: "border-box" as const,
};

interface ProjectForm {
  name: string;
  customer: string;
  start_date: string;
  end_date: string;
  total_funding: string;
  cost_share_amount: string;
  description:string;
}

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<ProjectForm>({
    name: "",
    customer: "",
    start_date: "",
    end_date: "",
    total_funding: "",
    cost_share_amount: "",
    description:""
  });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const data = {
      name: formData.name,
      customer: formData.customer,
      start_date: formData.start_date,
      end_date: formData.end_date || null,
      total_funding: formData.total_funding
        ? Number(formData.total_funding)
        : null,
      cost_share_amount: formData.cost_share_amount
        ? Number(formData.cost_share_amount)
        : null,
      desription:formData.description || null
    };

    //post project
    try {
      let response = await axios.post(
        `${API_URL}/projects/create`,
        data,
      );
      console.log("The response is", response.data);

      if (response){
        //then redirect back to home 
        navigate('/')

      }
    } catch (error) {
      console.error(error);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  return (
    <div
      style={{
        maxWidth: "500px",
        margin: "40px auto",
        padding: "20px",
        border: "1px solid #ddd",
        borderRadius: "6px",
        fontFamily: "sans-serif",
      }}
    >
      <h2>Create Project</h2>
      <p> This is where you create a project!</p>
      <form onSubmit={handleSubmit}
      style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}>
      <label>Project Name</label>

        <input
          style={inputStyle}
          name="name"
          placeholder="Project Name"
          value={formData.name}
          onChange={(e) => handleChange(e)}
        ></input>
                                  <label>Customer Name</label>

        <input
          style={inputStyle}
          name="customer"
          placeholder="Customer Name"
          value={formData.customer}
          onChange={(e) => handleChange(e)}
        ></input>
                          <label>Expected Start Date</label>

        <input
          style={inputStyle}
          type="date"
          name="start_date"
          placeholder="Start Date"
          value={formData.start_date}
          onChange={(e) => handleChange(e)}
        ></input>
                  <label>Expected End Date</label>

        <input
          style={inputStyle}
          type="date"
          name="end_date"
          placeholder="End Date"
          value={formData.end_date}
          onChange={(e) => handleChange(e)}
        ></input>
          <label>Description</label>



        <input
          style={inputStyle}
          type="text"
          name="description"
          placeholder="Description"
          value={formData.description}
          onChange={(e) => handleChange(e)}
        ></input>
                    <label>Total Funding</label>


        <input
          style={inputStyle}
          type="number"
          name="total_funding"
          placeholder="Total Funding"
          value={formData.total_funding}
          onChange={(e) => handleChange(e)}
        ></input>
        <label>Cost Share Amount</label>
        <input
          style={inputStyle}
          type="number"
          name="cost_share_amount"
          placeholder="Cost Share Amount "
          value={formData.cost_share_amount}
          onChange={(e) => handleChange(e)}
        ></input>
        <button type="submit">Create Project</button>
      </form>
    </div>
  );
}
