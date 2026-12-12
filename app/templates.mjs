const template = (name,summary,groups) => ({
  kind:'giroverbale-template',version:1,name,summary,
  items:Object.entries(groups).flatMap(([group,labels])=>labels.map(label=>({group,label})))
});
export const templates=[
  template('Workshop walk-through','A quick look at access, work areas and items that need follow-up.',{
    'Routes and access':['Are pedestrian routes clear?','Are entrances and exits easy to identify and unobstructed?','Are restricted areas clearly marked?'],
    'Housekeeping and condition':['Are there any visible obstructions, leaks or signs of damage on the floor?','Are tools and materials stored in the designated areas?','Is there anything the site lead should know about?']
  }),
  template('Opening a shared space','For meeting rooms, shared offices and small events.',{
    'Before opening':['Is the entrance clear and the room ready to use?','Are essential facilities available?','Are exit routes clear?'],
    'Handover':['Is the necessary equipment present?','Does the site lead know how to report problems or requests?']
  }),
  template('End-of-shift handover','Record what still needs doing before leaving the site.',{
    'Handover':['Has the next shift been briefed on completed work?','Have outstanding issues been recorded?','Is the next action clear, with an owner and due date?'],
    'Wrap-up':['Have materials and documents been handed over or stored?','Does the incoming lead have what they need to continue?']
  })
];
