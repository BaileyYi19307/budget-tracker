import '../styles/EquipmentPlanning.css'
import { API_URL } from "../config";

export default function EquipmentPlanning() {
  return (
    <div className="equipment-planning">

      <h2>EQUIPMENT PLANNING (Item-level)</h2>

      <div className="equipment-controls">
        <label>Filter:</label>
        <select>
          <option>All Months</option>
        </select>

        <label>Year:</label>
        <select>
          <option>2026</option>
        </select>
      </div>


      <h3>EQUIPMENT TIMELINE Estimated (Monthly)</h3>

      <div className="equipment-timeline">

        <div className="timeline-year">
          2026 ───────────────────────────────────────────────────────────────────────────
        </div>

        <div className="timeline-months">
          <span>Jan</span>
          <span>Feb</span>
          <span>Mar</span>
          <span>Apr</span>
          <span>May</span>
          <span>Jun</span>
          <span>Jul</span>
          <span>Aug</span>
        </div>

        <div className="timeline-bars">
          <span>|</span>
          <span>|</span>
          <span>|</span>
          <span>|</span>
          <span>|</span>
          <span>|</span>
          <span>|</span>
          <span>|</span>
        </div>

      </div>


      <table className="equipment-table">

        <thead>
          <tr>
            <th>Item / Description</th>
            <th>Estimated Qty</th>
            <th>Estimated Unit $</th>
            <th>Estimated Total $</th>
            <th>Order Month</th>
            <th>Notes</th>
          </tr>
        </thead>

        <tbody>

          <tr>
            <td><input type="text" defaultValue="DAS" /></td>
            <td><input type="number" defaultValue="1" /></td>
            <td><input type="text" defaultValue="30000" /></td>
            <td>30,000</td>
            <td><input type="text" defaultValue="May 2026" /></td>
            <td><input type="text" /></td>
          </tr>

        </tbody>

        <tfoot>
          <tr>
            <td colSpan={4}><strong>TOTAL EQUIPMENT (Filtered)</strong></td>
            <td colSpan={2}><strong>$74,500</strong></td>
          </tr>
        </tfoot>

      </table>

    </div>
  );
}