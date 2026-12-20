the drivers start trip should save into the database too jjust like the time in time out etc... in the driver\_trips

the daily summary should be visible after time out&#x20;

add confirmation modal on buttons. make the confimation modal a component i can reuse later on.

fix the overlay You've timed out for today. Review your summary below. cause if they time out at 2am the next day it might cause cnfusion or something when will the dtr reset so employees can time in again??

how to measure the ac

if the time in duration exceeds 8hours the excess is counted as OT. automatically

when i clock out i couldnt time in imedieately? the problem. if i time in on dec 13 then i time out on 14 the page restarts when its dec 14 i couldnt see the logs that i have during my time in on dec 13 since its already dec 14 at dusk and dawn

scroll pages\
okay nice, since the drivers dtr is complete. i need to do the office staffs next. their dtr is much simpler since its only the dtr\_punches no trips since theyre only at one place(office)

add another quick demo login for the wareshouse staff email <dekbermas@gmail.com> password demo123

add warehouse staff on the role base access. and routes

i need to make sure that the safety officers routes is okay and proper, cause when i tried to login as safety officer i can see the live roster page. but when i go to the my dtr im viewing the same side bar as employee or office staff which removes the live roster. make sure every sidebar for each roles are good and complete.

the time in is still not working for my dtr the take selfie isnt working and not saving into the database..

in the time sheet besides the weekdays i want to have the month and dayfor example Mon\[12/14]

on the time sheet there should be individual approve button inside the drop down(add last row)

for the trips can it be displayed in a table format separated by day, mon,tues - sun... something like that.\
i need to think of a way to add names of workers on the system that safety officers manage. maybe on the employee page on admin or office staffs.

in the admin employee page; add employee, the id should be automatically assigned based on the previous employee id EMP-000001 this would be the format of the id'd make sure that theres no duplicate id in the system validate it.

in the add employee modal i want the role field to be the first field since i want to be able to add workers, which dont require password. its just so its recorded on the system. each workers will be assigned to safety officers which are responsible for their dtr(time in breakout, break in and time out) so they wont have password. thats where the safety officer will be assigned. workers wont have role right?? since they dont have to sign in to the system. its just their position, skills, or labors(worker type) location/site that they will be working to. they will still have id format would be WRK-000001 and so on..

worker can have multiple safety officers just incase one is absent or busy other safety officers can time them in or time out(they just have to go to them)

also the SafetyOfficerDashboardPage.tsx. should be the page where in safety officers time in, break out, break in and time out workers.

***

todo:

need better criteria for OT, like when its past 6pm or 5pm its counted as OT.(something like this)

how does approval of dtr works?

when i take a break the trip end? can i just pause it maybe ? or keep the time running? how will that work?

add a validation to make sure that every first letter of name is capitalized and cannot be all caps and numbers

i still have to consider the Total OT night diff, and the other things like sss pagibig philhealth.(total deduction)

weeklydtr of employees should be able to see the other weeks dtr their previous weeks record should be accessible

\
npx freellmapi launch-codex --url <http://127.0.0.1:31415>
