export const screens = {
  'Live Analysis': {slug:'live',section:'Observe',description:'The study stimulus, participant feed, and live engagement evidence.'},
  'Overview': {slug:'overview',section:'Review',description:'A session-wide summary of recorded signals and observations.'},
  'Attention Maps': {slug:'maps',section:'Review',description:'Explore estimated gaze density and dwell within the study regions.'},
  'Session Insights': {slug:'insights',section:'Review',description:'Review changes over time. Gaps represent missing evidence, not disengagement.'},
  'Session Reports': {slug:'reports',section:'Review',description:'Review the latest completed session and download its research records.'},
  'Methods': {slug:'methods',section:'Configure',description:'How signals become estimates, and where interpretation should stop.'},
  'Settings': {slug:'settings',section:'Configure',description:'Set up your study, manage calibration, and control local session data.'},
};
export const screenHash = name => `#/${screens[name]?.slug||'live'}`;
export const screenFromHash = hash => Object.keys(screens).find(name=>screenHash(name)===hash)||'Live Analysis';
