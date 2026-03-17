-- PromoteHour Seed Data
-- Seeds initial journalists from MasterData
-- All seeded records use discovery_source='manual'

-- Helper function for dedup key generation
-- dedup_key = lowercase alphanumeric of name + '_' + lowercase alphanumeric of outlet

INSERT INTO journalists (name, outlet, email, beat, discovery_source, dedup_key, verified, active) VALUES
-- Tech Journalists
('Joanna Stern', 'The Wall Street Journal', 'joanna.stern@wsj.com', 'Personal technology, consumer electronics, gadget reviews', 'manual', 'joannastern_thewallstreetjournal', true, true),
('Brian X. Chen', 'The New York Times', 'bchen@nytimes.com', 'Personal technology, smartphones, consumer tech', 'manual', 'brianxchen_thenewyorktimes', true, true),
('Dieter Bohn', 'The Verge', 'dieter@theverge.com', 'Consumer electronics, smartphones, audio, wearables', 'manual', 'dieterbohn_theverge', true, true),
('Lauren Goode', 'WIRED', 'lauren.goode@wired.com', 'Technology, culture, consumer products', 'manual', 'laurengoode_wired', true, true),
('Geoffrey Fowler', 'The Washington Post', 'geoffrey.fowler@washpost.com', 'Technology, privacy, consumer products', 'manual', 'geoffreyfowler_thewashingtonpost', true, true),
('Jason Snell', 'Six Colors', 'jason@sixcolors.com', 'Apple products, Mac, iOS, audio, consumer tech', 'manual', 'jasonsnell_sixcolors', true, true),
('Nilay Patel', 'The Verge', 'nilay@theverge.com', 'Technology, consumer electronics, legal tech issues', 'manual', 'nilaypatel_theverge', true, true),
('Mark Gurman', 'Bloomberg', 'mgurman@bloomberg.net', 'Apple, tech industry news, product launches', 'manual', 'markgurman_bloomberg', true, true),

-- Business & Startup Journalists
('Ron Miller', 'TechCrunch', 'ron@techcrunch.com', 'Enterprise tech, SaaS, cloud, B2B software', 'manual', 'ronmiller_techcrunch', true, true),
('Sarah Perez', 'TechCrunch', 'sarah@techcrunch.com', 'Mobile apps, consumer tech, startups', 'manual', 'sarahperez_techcrunch', true, true),
('Alex Wilhelm', 'TechCrunch', 'alex@techcrunch.com', 'Startups, venture capital, tech funding', 'manual', 'alexwilhelm_techcrunch', true, true),
('Natasha Mascarenhas', 'TechCrunch', 'natasha@techcrunch.com', 'Startups, edtech, diversity in tech', 'manual', 'natashamascarenhas_techcrunch', true, true),
('Ingrid Lunden', 'TechCrunch', 'ingrid@techcrunch.com', 'European tech, mobile, enterprise, M&A', 'manual', 'ingridlunden_techcrunch', true, true),

-- Finance & Fintech
('Emily Glazer', 'The Wall Street Journal', 'emily.glazer@wsj.com', 'Banking, finance, Wall Street', 'manual', 'emilyglazer_thewallstreetjournal', true, true),
('Ryan Browne', 'CNBC', 'ryan.browne@cnbc.com', 'Fintech, cryptocurrency, European tech', 'manual', 'ryanbrowne_cnbc', true, true),
('Kate Rooney', 'CNBC', 'kate.rooney@cnbc.com', 'Fintech, venture capital, payments', 'manual', 'katerooney_cnbc', true, true),

-- Health & Biotech
('Rebecca Robbins', 'STAT News', 'rrobbins@statnews.com', 'Pharma, biotech, FDA, drug development', 'manual', 'rebeccarobbins_statnews', true, true),
('Matthew Herper', 'STAT News', 'mherper@statnews.com', 'Biotech, oncology, drug pricing', 'manual', 'matthewherper_statnews', true, true),
('Amy Dockser Marcus', 'The Wall Street Journal', 'amy.marcus@wsj.com', 'Health, medicine, patients', 'manual', 'amydockserMarcus_thewallstreetjournal', true, true),

-- Consumer & Retail
('Phil Wahba', 'Fortune', 'pwahba@fortune.com', 'Retail, consumer brands, e-commerce', 'manual', 'philwahba_fortune', true, true),
('Lauren Thomas', 'CNBC', 'lauren.thomas@cnbc.com', 'Retail, consumer spending, e-commerce', 'manual', 'laurenthomas_cnbc', true, true),

-- Audio & Headphones Specialists
('Brent Butterworth', 'Sound & Vision', null, 'Headphones, speakers, audio equipment reviews', 'manual', 'brentbutterworth_soundvision', false, true),
('Steve Guttenberg', 'CNET', null, 'Audio gear, headphones, speakers, hi-fi', 'manual', 'steveguttenberg_cnet', false, true),
('Rtings Reviewer', 'RTINGS.com', null, 'Headphones, earbuds, speakers, ANC, sound quality testing', 'manual', 'rtingsreviewer_rtingscom', false, true),

-- Energy & Sustainability
('Akshat Rathi', 'Bloomberg Green', 'arathi@bloomberg.net', 'Climate change, clean energy, sustainability', 'manual', 'akshatrathi_bloomberggreen', true, true),
('David Roberts', 'Volts Newsletter', null, 'Clean energy, climate policy, energy transition', 'manual', 'davidroberts_voltsnewsletter', false, true),

-- Newsletters
('Ben Thompson', 'Stratechery', null, 'Tech strategy, business models, big tech analysis', 'manual', 'benthompson_stratechery', false, true),
('Casey Newton', 'Platformer', null, 'Social media, big tech, Silicon Valley culture', 'manual', 'caseynewton_platformer', false, true),
('Lulu Meservey', 'Substack', null, 'Startups, communications, PR', 'manual', 'lulumeservey_substack', false, true)

ON CONFLICT (dedup_key) DO NOTHING;
