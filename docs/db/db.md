create table public.driver\_trips (
id uuid not null default extensions.uuid\_generate\_v4 (),
driver\_id uuid null,
project\_id uuid null,
origin character varying(100) not null,
destination character varying(100) not null,
purpose text null,
departure\_date timestamp with time zone not null,
departure\_time time with time zone not null,
arrival\_date timestamp with time zone null,
arrival\_time time with time zone null,
distance\_km numeric(8, 2) null,
fuel\_consumed numeric(8, 2) null,
status character varying(20) null default 'scheduled'::character varying,
notes text null,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
vehicle\_id uuid null,
constraint driver\_trips\_pkey primary key (id),
constraint driver\_trips\_driver\_id\_fkey foreign KEY (driver\_id) references employee\_profiles (id) on delete CASCADE,
constraint driver\_trips\_project\_id\_fkey foreign KEY (project\_id) references projects (id),
constraint driver\_trips\_status\_check check (
(
(status)::text = any (
(
array\[
'scheduled'::character varying,
'in\_progress'::character varying,
'completed'::character varying,
'cancelled'::character varying
]
)::text\[]
)
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_driver\_trips\_driver\_id on public.driver\_trips using btree (driver\_id) TABLESPACE pg\_default;

create index IF not exists idx\_driver\_trips\_status on public.driver\_trips using btree (status) TABLESPACE pg\_default;

create index IF not exists idx\_driver\_trips\_departure\_date on public.driver\_trips using btree (departure\_date) TABLESPACE pg\_default;

create index IF not exists idx\_driver\_trips\_project\_id on public.driver\_trips using btree (project\_id) TABLESPACE pg\_default;

***

create table public.dtr\_punches (
id uuid not null default gen\_random\_uuid (),
user\_id uuid not null,
work\_date date not null,
label text not null,
punched\_at timestamp with time zone not null default now(),
client\_time timestamp with time zone null,
lat double precision not null,
lng double precision not null,
accuracy\_m double precision not null,
nearest\_site text null,
distance\_m double precision null,
within\_site boolean not null default false,
photo\_url text null,
created\_at timestamp with time zone not null default now(),
updated\_at timestamp with time zone not null default now(),
employee\_id text null,
employee\_name text null,
full\_location text null,
review\_status text null,
reviewed\_by uuid null,
reviewed\_at timestamp with time zone null,
admin\_inserted boolean not null default false,
inserted\_by uuid null,
inserted\_at timestamp with time zone null,
constraint dtr\_punches\_pkey primary key (id),
constraint dtr\_punches\_inserted\_by\_fkey foreign KEY (inserted\_by) references auth.users (id),
constraint dtr\_punches\_reviewed\_by\_fkey foreign KEY (reviewed\_by) references auth.users (id),
constraint dtr\_punches\_user\_id\_fkey foreign KEY (user\_id) references auth.users (id) on delete CASCADE,
constraint dtr\_punches\_label\_check check (
(
label = any (
array\[
'AM IN'::text,
'AM OUT'::text,
'PM IN'::text,
'PM OUT'::text,
'OT IN'::text,
'OT OUT'::text,
'TIME IN'::text,
'BREAK OUT'::text,
'BREAK IN'::text,
'TIME OUT'::text
]
)
)
),
constraint dtr\_punches\_review\_status\_check check (
(
review\_status = any (array\['approved'::text, 'rejected'::text])
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_dtr\_punches\_user\_date on public.dtr\_punches using btree (user\_id, work\_date) TABLESPACE pg\_default;

create index IF not exists idx\_dtr\_punches\_date on public.dtr\_punches using btree (work\_date) TABLESPACE pg\_default;

create index IF not exists idx\_dtr\_punches\_review\_status on public.dtr\_punches using btree (review\_status) TABLESPACE pg\_default;

create trigger update\_dtr\_punches\_updated\_at BEFORE
update on dtr\_punches for EACH row
execute FUNCTION update\_updated\_at\_column ();

***

create table public.employee\_profiles (
id uuid not null,
employee\_id character varying(20) not null,
full\_name character varying(100) not null,
email character varying(100) not null,
phone character varying(20) null,
department character varying(50) null,
"position" character varying(50) null,
role\_id uuid null,
employment\_type character varying(20) null default 'Regular'::character varying,
status character varying(20) null default 'active'::character varying,
date\_hired timestamp with time zone null,
date\_left timestamp with time zone null,
avatar\_url text null,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
constraint employee\_profiles\_pkey primary key (id),
constraint employee\_profiles\_employee\_id\_key unique (employee\_id),
constraint employee\_profiles\_id\_fkey foreign KEY (id) references auth.users (id) on delete CASCADE,
constraint employee\_profiles\_role\_id\_fkey foreign KEY (role\_id) references roles (id),
constraint employee\_profiles\_employment\_type\_check check (
(
(employment\_type)::text = any (
(
array\[
'Regular'::character varying,
'Casual'::character varying,
'Contract'::character varying,
'Part-time'::character varying
]
)::text\[]
)
)
),
constraint employee\_profiles\_status\_check check (
(
(status)::text = any (
(
array\[
'active'::character varying,
'inactive'::character varying,
'on\_leave'::character varying
]
)::text\[]
)
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_employee\_profiles\_role\_id on public.employee\_profiles using btree (role\_id) TABLESPACE pg\_default;

create index IF not exists idx\_employee\_profiles\_department on public.employee\_profiles using btree (department) TABLESPACE pg\_default;

create index IF not exists idx\_employee\_profiles\_status on public.employee\_profiles using btree (status) TABLESPACE pg\_default;

***

create table public.leave\_balances (
id uuid not null default extensions.uuid\_generate\_v4 (),
employee\_id uuid null,
vacation\_days numeric(5, 2) null default 15.0,
sick\_days numeric(5, 2) null default 10.0,
personal\_days numeric(5, 2) null default 5.0,
sil\_days numeric(5, 2) null default 5.0,
used\_vacation numeric(5, 2) null default 0,
used\_sick numeric(5, 2) null default 0,
used\_personal numeric(5, 2) null default 0,
used\_sil numeric(5, 2) null default 0,
carry\_over\_days numeric(5, 2) null default 0,
reset\_date date null default (
(
date\_trunc('year'::text, now()) + '1 year'::interval
) - '1 day'::interval
),
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
constraint leave\_balances\_pkey primary key (id),
constraint leave\_balances\_employee\_id\_key unique (employee\_id),
constraint leave\_balances\_employee\_id\_fkey foreign KEY (employee\_id) references employee\_profiles (id) on delete CASCADE
) TABLESPACE pg\_default;

create index IF not exists idx\_leave\_balances\_employee\_id on public.leave\_balances using btree (employee\_id) TABLESPACE pg\_default;

***

create table public.leaves (
id uuid not null default extensions.uuid\_generate\_v4 (),
employee\_id uuid null,
leave\_type character varying(20) not null,
start\_date date not null,
end\_date date not null,
reason text null,
status character varying(20) null default 'pending'::character varying,
approved\_by uuid null,
approved\_at timestamp with time zone null,
remarks text null,
days\_requested numeric(3, 1) null default 0,
days\_approved numeric(3, 1) null default 0,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
constraint leaves\_pkey primary key (id),
constraint leaves\_approved\_by\_fkey foreign KEY (approved\_by) references employee\_profiles (id),
constraint leaves\_employee\_id\_fkey foreign KEY (employee\_id) references employee\_profiles (id) on delete CASCADE,
constraint leaves\_leave\_type\_check check (
(
(leave\_type)::text = any (
(
array\[
'vacation'::character varying,
'sick'::character varying,
'personal'::character varying,
'emergency'::character varying,
'maternity'::character varying,
'paternity'::character varying,
'SIL'::character varying
]
)::text\[]
)
)
),
constraint leaves\_status\_check check (
(
(status)::text = any (
(
array\[
'pending'::character varying,
'approved'::character varying,
'rejected'::character varying,
'cancelled'::character varying
]
)::text\[]
)
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_leaves\_status on public.leaves using btree (status) TABLESPACE pg\_default;

create index IF not exists idx\_leaves\_dates on public.leaves using btree (start\_date, end\_date) TABLESPACE pg\_default;

create index IF not exists idx\_leaves\_employee\_id on public.leaves using btree (employee\_id) TABLESPACE pg\_default;

create index IF not exists idx\_leaves\_leave\_type on public.leaves using btree (leave\_type) TABLESPACE pg\_default;

***

create table public.procedures (
id uuid not null default extensions.uuid\_generate\_v4 (),
title character varying(100) not null,
category character varying(50) not null,
description text null,
content text null,
status character varying(20) null default 'published'::character varying,
created\_by uuid null,
department\_restricted character varying(50) null,
file\_url text null,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
constraint procedures\_pkey primary key (id),
constraint procedures\_created\_by\_fkey foreign KEY (created\_by) references employee\_profiles (id),
constraint procedures\_status\_check check (
(
(status)::text = any (
(
array\[
'draft'::character varying,
'published'::character varying,
'archived'::character varying
]
)::text\[]
)
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_procedures\_category on public.procedures using btree (category) TABLESPACE pg\_default;

create index IF not exists idx\_procedures\_status on public.procedures using btree (status) TABLESPACE pg\_default;

create index IF not exists idx\_procedures\_created\_by on public.procedures using btree (created\_by) TABLESPACE pg\_default;

***

create table public.projects (
id uuid not null default extensions.uuid\_generate\_v4 (),
name character varying(100) not null,
client character varying(100) null,
description text null,
status character varying(20) null default 'active'::character varying,
start\_date timestamp with time zone null,
end\_date timestamp with time zone null,
budget numeric(12, 2) null,
manager\_id uuid null,
location character varying(100) null,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
is\_active boolean null default true,
constraint projects\_pkey primary key (id),
constraint projects\_name\_unique unique (name),
constraint projects\_manager\_id\_fkey foreign KEY (manager\_id) references employee\_profiles (id),
constraint projects\_status\_check check (
(
(status)::text = any (
(
array\[
'active'::character varying,
'on\_hold'::character varying,
'completed'::character varying,
'cancelled'::character varying
]
)::text\[]
)
)
)
) TABLESPACE pg\_default;

create index IF not exists idx\_projects\_status on public.projects using btree (status) TABLESPACE pg\_default;

create index IF not exists idx\_projects\_manager\_id on public.projects using btree (manager\_id) TABLESPACE pg\_default;

***

create table public.roles (
id uuid not null default extensions.uuid\_generate\_v4 (),
name character varying(50) not null,
description text null,
created\_at timestamp with time zone null default now(),
updated\_at timestamp with time zone null default now(),
constraint roles\_pkey primary key (id),
constraint roles\_name\_key unique (name)
) TABLESPACE pg\_default;

***

create table public.sites (
id uuid not null default gen\_random\_uuid (),
name text not null,
lat double precision not null,
lng double precision not null,
radius\_m integer not null default 200,
type text not null,
created\_at timestamp with time zone not null default now(),
updated\_at timestamp with time zone not null default now(),
constraint sites\_pkey primary key (id),
constraint sites\_type\_check check (
(
type = any (array\['driver'::text, 'office'::text])
)
)
) TABLESPACE pg\_default;

create trigger update\_sites\_updated\_at BEFORE
update on sites for EACH row
execute FUNCTION update\_updated\_at\_column ();
