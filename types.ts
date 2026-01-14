export enum AreaStatus {
  ARCHIVED = 'Arquivada',
  STANDBY = 'Stand By',
  PROSPECTION = 'Prospecção',
  COMPLETED = 'Concluída',
  IN_PROGRESS = 'Em Andamento'
}

export enum PropertyType {
  RESIDENTIAL = 'Residencial',
  COMMERCIAL = 'Comercial',
  INDUSTRIAL = 'Industrial',
  LOGISTICS = 'Logístico',
  INSTITUTIONAL = 'Institucional'
}

export enum TransactionType {
  SALE = 'Venda',
  LEASE = 'Locação',
  EXCHANGE = 'Permuta'
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface AreaData {
  id: string;
  name: string;
  status: AreaStatus;
  coordinates: Coordinates;
  polygon: Coordinates[];
  location: string;
  sizeM2: number;
  sizeAlqueire: number;
  totalValue: number;
  pricePerM2: number;
  pricePerAlqueire: number;
  usageType: PropertyType;
  transaction: TransactionType;
  insertDate: string;
  surveyDate: string;
  lastUpdate: string;
  realtor: string;
  adLink: string;
  acceptsExchange: boolean;
  isAvailable: boolean;
  surroundingsContext: string;
  technicalNotes: string;
  // Campos UTM para geolocalização profissional
  utmEasting?: number;
  utmNorthing?: number;
  utmZone?: number;
  utmHemisphere?: 'Norte' | 'Sul';
}

export interface UrbanParams {
  zoning: string;
  masterPlan: string;
  utilizationCoefficient: number;
  occupancyRate: number; // %
  permeableArea: number; // %
  heightLimit: number; // meters
  officialSource: string;
}

export interface ConstructionCosts {
  landPurchase: number;
  cleaningAndRemoval: number;
  earthwork: {
    cut: number;
    fill: number;
    total: number;
  };
  landscaping: number;
  externalPaving: number;
  externalInstallations: number;
  warehouses: number;
  annexes: number;
  projects: number;
  indirectCosts: number;
  adminFees: number;
  taxes: {
    iss: number;
    municipal: number;
    federal: number;
  };
}

export interface FeasibilityAnalysis {
  id: string;
  name: string;
  areaId: string;
  urbanParams: UrbanParams;
  commercialData: {
    saleValueM2: number;
    leaseValueM2: number;
    abl: number;
    partnershipPercentage: number;
  };
  constructionCosts: ConstructionCosts;
  results: {
    totalArea: number;
    netArea: number;
    units: number;
    floors: number;
    buildings: number;
    totalGlobalCost: number;
  };
}

export interface Project {
  id: string;
  clientName: string;
  analyses: FeasibilityAnalysis[];
  createdAt: string;
}