import { PermissionCode } from './auth.models';

export interface AppRouteData {
  title: string;
  description: string;
  requiredPermissions: PermissionCode[];
  stage: number;
  implemented: boolean;
  showInSidebar: boolean;
  plannedFeatures?: string[];
}
