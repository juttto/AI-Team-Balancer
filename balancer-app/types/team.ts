export interface Task {
  task_name: string;
  estimated_hours_left: number;
}

export interface TeamMember {
  id: number;
  name: string;
  skills: string[];
  logged_hours_this_week: number;
  status: "overloaded" | "optimal" | "bench";
  current_tasks: Task[];
}

export interface TeamData {
  team_name: string;
  sprint_capacity_hours_per_person: number;
  members: TeamMember[];
}

export interface AnalyzeResponse {
  success: boolean;
  recommendation: string;
}
