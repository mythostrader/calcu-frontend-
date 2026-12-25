import { createContext, type ReactNode } from 'react';

// The admin app supplies its Users screen here, so the ERP can show it as one of its own pages.
export const UsersPanelContext = createContext<ReactNode>(null);
