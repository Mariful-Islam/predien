CREATE FUNCTION enforce_topic_hierarchy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  ancestor_id text;
  ancestor_depth integer := 0;
  subtree_depth integer;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.parent IS NOT DISTINCT FROM OLD.parent THEN
    RETURN NEW;
  END IF;
  IF NEW.parent IS NULL THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(735108921);
  ancestor_id := NEW.parent;
  WHILE ancestor_id IS NOT NULL LOOP
    ancestor_depth := ancestor_depth + 1;
    IF ancestor_id = NEW._id OR ancestor_depth > 2 THEN
      RAISE EXCEPTION 'Categories can be nested up to three levels and cannot contain cycles' USING ERRCODE = '23514';
    END IF;
    SELECT parent INTO ancestor_id FROM topics WHERE _id = ancestor_id;
  END LOOP;

  WITH RECURSIVE subtree(id, depth, visited) AS (
    SELECT NEW._id, 0, ARRAY[NEW._id]
    UNION ALL
    SELECT t._id, s.depth + 1, s.visited || t._id
    FROM topics t JOIN subtree s ON t.parent = s.id
    WHERE NOT t._id = ANY(s.visited)
  )
  SELECT max(depth) INTO subtree_depth FROM subtree;

  IF ancestor_depth + subtree_depth > 2 THEN
    RAISE EXCEPTION 'Moving this category would nest its subcategories beyond three levels' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER topics_hierarchy_guard
BEFORE INSERT OR UPDATE OF parent ON topics
FOR EACH ROW EXECUTE FUNCTION enforce_topic_hierarchy();

ALTER TABLE blogs ADD COLUMN "backlinkSources" jsonb NOT NULL DEFAULT '[]'::jsonb;
