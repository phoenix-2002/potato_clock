import 'styled-components';
import { MorandiTheme } from './renderer/theme';

declare module 'styled-components' {
  type Theme = typeof MorandiTheme;
  export interface DefaultTheme extends Theme {}
}
