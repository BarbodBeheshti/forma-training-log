// The first variant is the default. Each station has its own history and increments.
const LIFTS = {}
function station(id,name,group,unit,step,strategy,rest,cue){
 LIFTS[id]={id,name,group,unit,step,strategy,rest,cue}
}
station('lp','Leg press','quads','kg',5,'knee',150,'Warm up with 2–3 light sets. Skip if your knees aren’t comfortable. Review walking and stairs the next morning.')
station('rdl','Barbell Romanian deadlift','hamstrings','kg total',2.5,'load',150,'Include the bar. Warm up with 1–2 light sets. Push your hips back and keep the bar close.')
station('dbrdl','Dumbbell Romanian deadlift','hamstrings','kg / hand',2,'load',150,'Log one dumbbell. Hinge at the hips and keep the weights close.')
station('calf','Standing calf raise','calves','kg',2.5,'reps',105,'Pause at the bottom and rise without bouncing.')
station('curl','Seated leg curl','hamstrings','kg',2.5,'reps',105,'Keep your hips on the pad. Lower under control.')
station('abs','Lying leg raise','abs','bodyweight',0,'body',90,'Bend your knees as needed. Lift your pelvis gently without swinging.')
station('cable','Cable mid row','back','kg',2.5,'load',150,'Pull to your mid ribs with a steady torso. Pause briefly.')
station('hammer','Hammer Strength chest press','chest','kg / side',1.25,'load',150,'Use a comfortable grip and range. Stop if pain returns.')
station('pulldown','Cable lat pulldown','lats','kg',2.5,'load',150,'Drive your elbows down. Use the same grip and seat height each time.')
station('lateral','Machine lateral raise','side delts','kg',2.5,'reps',90,'Lead with your elbows. Keep the movement smooth.')
station('lateral2','Lateral raise · Machine 2','side delts','kg',2.5,'reps',90,'Lead with your elbows. Keep the movement smooth.')
station('biceps','Biceps curl machine','biceps','kg',2.5,'reps',100,'Keep your upper arms still and lower slowly.')
station('rope','Rope pressdown','triceps','kg',2.5,'reps',100,'Keep elbows close to your ribs. Avoid rocking.')
station('tri','Triceps extension machine','triceps','kg',2.5,'reps',100,'Keep your upper arms still.')
station('seated','Seated calf raise','calves','kg',2.5,'reps',100,'Lower slowly. Pause at the bottom.')
station('thrust','Hip thrust machine','glutes','kg',5,'load',120,'Use a comfortable setup. Finish without arching your lower back.')
station('stand','Standing leg curl','hamstrings','kg',2.5,'reps',105,'Work both legs before resting. Record the weaker side.')
station('mid','Plate-loaded mid row','back','kg / side',1.25,'load',150,'Pull to your mid ribs. Pause without shrugging.')
station('panatta','Panatta high-to-low row','lats','kg / side',1.25,'load',150,'Pull your elbows towards your hips. Use the same starting position.')
station('high','Hammer Strength high-to-low row','lats','kg / side',1.25,'load',150,'Keep your torso steady. Guide elbows down towards your hips.')
station('reverse','Reverse pec deck','rear delts','kg',2.5,'reps',105,'Sweep your arms outwards without forcing the end range.')
station('hcurl','Rope hammer curl','biceps','kg',2.5,'reps',100,'Use the low cable. Keep palms facing each other.')
station('flat','Flat machine chest press','chest','kg',2.5,'load',150,'Use a comfortable grip. Keep your back supported.')
// Existing day and station keys identify workouts in old logs and backups.
// Only the presentation order changes. Each block runs Thursday to Wednesday.
const WEEK_START='2026-12-17'
const WEEK=[['Thursday',5],['Friday',4],['Saturday',3],['Sunday',6],['Monday',1],['Tuesday',0],['Wednesday',2]]
const DAYS=Object.fromEntries(WEEK.map(([name,slot])=>[slot,name]))
const PLAN=[
 ['Quads & hamstrings','Lower A',35,[['lp',1,10,12,4],['rdl',2,8,10,3,'dbrdl'],['calf',2,8,12,2],['curl',2,8,12,3,'stand'],['abs',2,8,12,2]]],
 ['Upper body','Upper',45,[['cable',3,6,10,2],['hammer',3,8,12,3,'flat'],['pulldown',1,8,12,2],['lateral',2,10,12,2,'lateral2'],['biceps',2,8,12,2],['rope',2,8,12,2,'tri']]],
 null,
 ['Calves & glutes','Lower B',40,[['lp',1,10,12,4],['calf',2,8,12,2],['seated',2,10,12,2],['thrust',2,10,12,3],['stand',2,10,12,3,'curl'],['abs',2,10,12,2]]],
 ['Back & biceps','Pull',50,[['mid',3,6,10,2],['pulldown',2,8,12,2],['panatta',3,8,12,2,'high'],['reverse',2,10,12,2],['biceps',2,8,12,2],['hcurl',2,8,12,2,'biceps']]],
 ['Chest, delts & triceps','Push',30,[['flat',3,8,12,3,'hammer'],['lateral',3,10,12,2,'lateral2'],['rope',2,8,12,2,'tri']]],
 null
]
