-- Sample portfolio used by `pnpm demo`. Skipped once any project exists.
INSERT INTO projects (
  name,
  project_status,
  contracted_customer,
  end_customer,
  total_funding,
  cost_share_amount,
  project_duration,
  description,
  department_name,
  lead_researcher,
  notes
)
SELECT *
FROM (
  VALUES
    (
      'Coastal Erosion Study',
      'Project Deployment',
      'University of Texas',
      'NOAA',
      2400000,
      400000,
      24,
      'Multi-year field study of shoreline change along the Gulf Coast, covering sensors, travel, and vessel time.',
      'ONS',
      'Dr. Maya Chen',
      'Demo project. Open Equipment, Travel, and Labour planning to walk through a live budget.'
    ),
    (
      'Grid Resilience Pilot',
      'In Contract Negotiations',
      'Pacific Northwest National Lab',
      'Department of Energy',
      1150000,
      150000,
      18,
      'Pilot deployment of monitoring equipment on a regional distribution circuit.',
      'DSS',
      'Dr. Andre Walsh',
      NULL
    ),
    (
      'Vaccine Cold-Chain Study',
      'Project Completed',
      'Johns Hopkins University',
      'World Health Organization',
      860000,
      0,
      12,
      'Completed study of last-mile cold-chain failures and shipping cost overruns.',
      'IS',
      'Dr. Priya Shah',
      NULL
    ),
    (
      'Urban Heat Mapping',
      'Proposal Development',
      'City of Boston',
      'City of Boston',
      420000,
      50000,
      9,
      'Proposal to map neighborhood heat exposure and estimate fieldwork costs.',
      'ML',
      'Dr. Luis Ortega',
      NULL
    ),
    (
      'Autonomous Survey Buoys',
      'Possible Opportunity',
      'Woods Hole Oceanographic Institution',
      'National Science Foundation',
      1800000,
      200000,
      36,
      'Early-stage opportunity for a buoy fleet, shipping, and multi-season labour plan.',
      'OSS',
      'Dr. Helen Park',
      NULL
    )
) AS seed (
  name,
  project_status,
  contracted_customer,
  end_customer,
  total_funding,
  cost_share_amount,
  project_duration,
  description,
  department_name,
  lead_researcher,
  notes
)
WHERE NOT EXISTS (SELECT 1 FROM projects);
