import '../styles/TravelPlanning.css'
import { API_URL } from "../config";

export default function TravelPlanning() {
  return (
    <div className="travel-planning">

      <h2>TRAVEL PLANNING (Estimates)</h2>

      <table className="travel-table">
        <thead>
          <tr>
            <th>Destination</th>
            <th>Month</th>
            <th>Duration</th>
            <th>Travelers</th>
            <th>Purpose</th>
            <th>Est. Flight</th>
            <th>Est. Hotel</th>
            <th>Car</th>
            <th>Per diem</th>
            <th>Est. Total</th>
            <th>Requested by</th>
          </tr>
        </thead>

        <tbody>

          <tr>
            <td><input type="text" defaultValue="San Diego" /></td>
            <td><input type="text" defaultValue="Jun" /></td>
            <td><input type="text" defaultValue="4 days" /></td>
            <td><input type="text" defaultValue="Billy" /></td>
            <td><input type="text" defaultValue="Conference" /></td>
            <td><input type="text" defaultValue="1200" /></td>
            <td><input type="text" defaultValue="1000" /></td>
            <td><input type="text" defaultValue="0" /></td>
            <td><input type="text" defaultValue="200" /></td>
            <td>2200</td>
            <td><input type="text" defaultValue="Billy" /></td>
          </tr>

          <tr>
            <td><input type="text" defaultValue="Boston" /></td>
            <td><input type="text" defaultValue="Mar" /></td>
            <td><input type="text" defaultValue="3 days" /></td>
            <td><input type="text" defaultValue="Sarper" /></td>
            <td><input type="text" defaultValue="Collaboration" /></td>
            <td><input type="text" defaultValue="600" /></td>
            <td><input type="text" defaultValue="750" /></td>
            <td><input type="text" defaultValue="0" /></td>
            <td><input type="text" defaultValue="200" /></td>
            <td>1350</td>
            <td><input type="text" defaultValue="Jane" /></td>
          </tr>

        </tbody>

        <tfoot>
          <tr>
            <td colSpan={9}><strong>TOTAL TRAVEL (Filtered)</strong></td>
            <td colSpan={2}><strong>$3,550</strong></td>
          </tr>
        </tfoot>

      </table>

    </div>
  );
}