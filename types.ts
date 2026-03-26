
export interface Projector {
  id: string;
  name: string;
  wattage: number;
  count: number;
}

export interface PlannedItem extends Projector {
  planId: string;
}

export interface Bar {
  id: string;
  name: string;
  limitAmps: number;
  items: PlannedItem[];
}

export interface Circuit {
  id: string;
  name: string;
  amperage: number;
  voltage: number;
  assignedProjectors: Array<{
    projectorId: string;
    quantity: number;
  }>;
}

export interface CalculationResult {
  totalWatts: number;
  totalAmps: number;
  isOverloaded: boolean;
  utilizationPercentage: number;
}
