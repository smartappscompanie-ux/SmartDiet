-- =========================================================
-- DIARIO FIT - SCRIPT COMPLETO DE RECONSTRUCAO
-- Executar no SQL Editor do Supabase apenas quando quiseres
-- apagar e recriar a base de dados da aplicacao.
--
-- ATENCAO: elimina perfis, dietas, dias e cardio.
-- NAO elimina auth.users nem as contas Google.
-- =========================================================

DROP VIEW IF EXISTS public.resumo_mensal CASCADE;
DROP FUNCTION IF EXISTS public.guardar_dia(bigint, date, numeric, integer, integer, integer, boolean, integer, jsonb);
DROP TABLE IF EXISTS public.dia_cardio CASCADE;
DROP TABLE IF EXISTS public.dia CASCADE;
DROP TABLE IF EXISTS public.dieta CASCADE;
DROP TABLE IF EXISTS public.cardio_tipo CASCADE;
DROP TABLE IF EXISTS public.perfil CASCADE;

CREATE TABLE public.perfil (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL CHECK (length(trim(username)) > 0),
  is_admin boolean NOT NULL DEFAULT false,
  sexo text NOT NULL CHECK (sexo IN ('M','F')),
  idade integer NOT NULL CHECK (idade BETWEEN 10 AND 100),
  altura_cm integer NOT NULL CHECK (altura_cm BETWEEN 30 AND 230),
  bonus_base_pct numeric(4,1) NOT NULL DEFAULT 10 CHECK (bonus_base_pct BETWEEN 0 AND 25),
  modo_meta text NOT NULL DEFAULT 'auto' CHECK (modo_meta IN ('auto','manual')),
  meta_manual_kcal integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT perfil_meta_manual_valida CHECK (modo_meta <> 'manual' OR meta_manual_kcal > 0)
);

CREATE TABLE public.dieta (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.perfil(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('bulk','cut','manutencao')),
  data_inicio date NOT NULL,
  data_fim date,
  ajuste_kcal integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dieta_datas_validas CHECK (data_fim IS NULL OR data_fim >= data_inicio),
  CONSTRAINT dieta_id_user_unique UNIQUE (id, user_id)
);

CREATE TABLE public.dia (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL,
  dieta_id bigint NOT NULL,
  data date NOT NULL,
  peso_kg numeric(4,1),
  kcal_ingeridas integer,
  passos integer,
  treino_minutos integer NOT NULL DEFAULT 0,
  ref_livre boolean NOT NULL DEFAULT false,
  meta_kcal integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dia_user_dieta_fk FOREIGN KEY (dieta_id,user_id)
    REFERENCES public.dieta(id,user_id) ON DELETE CASCADE,
  CONSTRAINT dia_user_data_unique UNIQUE (user_id,data),
  CONSTRAINT dia_peso_valido CHECK (peso_kg IS NULL OR peso_kg > 0),
  CONSTRAINT dia_kcal_valido CHECK (kcal_ingeridas IS NULL OR kcal_ingeridas >= 0),
  CONSTRAINT dia_passos_validos CHECK (passos IS NULL OR passos >= 0),
  CONSTRAINT dia_treino_valido CHECK (treino_minutos >= 0),
  CONSTRAINT dia_meta_valida CHECK (meta_kcal IS NULL OR meta_kcal > 0)
);

CREATE TABLE public.cardio_tipo (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  tipo_intensidade text NOT NULL CHECK (tipo_intensidade IN ('watts','bpm','kmh')),
  formula_key text NOT NULL
);

CREATE TABLE public.dia_cardio (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  dia_id bigint NOT NULL REFERENCES public.dia(id) ON DELETE CASCADE,
  cardio_tipo_id integer NOT NULL REFERENCES public.cardio_tipo(id),
  minutos integer NOT NULL CHECK (minutos > 0),
  intensidade numeric NOT NULL CHECK (intensidade > 0),
  kcal_estimadas integer CHECK (kcal_estimadas IS NULL OR kcal_estimadas >= 0)
);

INSERT INTO public.cardio_tipo (nome,tipo_intensidade,formula_key) VALUES
 ('Bicicleta','watts','bike_watts'),
 ('Elíptica','watts','elliptical_watts'),
 ('Esteira - caminhada','kmh','treadmill_walk'),
 ('Esteira - corrida','kmh','treadmill_run');

CREATE INDEX idx_dieta_user_data ON public.dieta(user_id,data_inicio);
CREATE INDEX idx_dia_user_data ON public.dia(user_id,data DESC);
CREATE INDEX idx_dia_dieta_data ON public.dia(dieta_id,data);
CREATE INDEX idx_dia_cardio_dia ON public.dia_cardio(dia_id);

ALTER TABLE public.perfil ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dieta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dia ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cardio_tipo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dia_cardio ENABLE ROW LEVEL SECURITY;

CREATE POLICY perfil_select_own ON public.perfil
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY perfil_insert_own ON public.perfil
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid() AND is_admin = false);
CREATE POLICY perfil_update_own ON public.perfil
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY dieta_all_own ON public.dieta
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY dia_all_own ON public.dia
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY dia_cardio_all_own ON public.dia_cardio
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.dia d WHERE d.id = dia_cardio.dia_id AND d.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.dia d WHERE d.id = dia_cardio.dia_id AND d.user_id = auth.uid()));

CREATE POLICY cardio_tipo_select_authenticated ON public.cardio_tipo
  FOR SELECT TO authenticated USING (true);

GRANT USAGE ON SCHEMA public TO authenticated;
REVOKE ALL ON TABLE public.perfil,public.dieta,public.dia,public.cardio_tipo,public.dia_cardio FROM anon,authenticated;

GRANT SELECT ON public.perfil TO authenticated;
GRANT INSERT (id,username,sexo,idade,altura_cm,bonus_base_pct,modo_meta,meta_manual_kcal)
  ON public.perfil TO authenticated;
GRANT UPDATE (username,sexo,idade,altura_cm,bonus_base_pct,modo_meta,meta_manual_kcal)
  ON public.perfil TO authenticated;

GRANT SELECT,INSERT,UPDATE,DELETE ON public.dieta,public.dia,public.dia_cardio TO authenticated;
GRANT SELECT ON public.cardio_tipo TO authenticated;

DO $$
DECLARE seq_name text;
BEGIN
  seq_name := pg_get_serial_sequence('public.dieta','id');
  EXECUTE format('GRANT USAGE,SELECT ON SEQUENCE %s TO authenticated',seq_name);
  seq_name := pg_get_serial_sequence('public.dia','id');
  EXECUTE format('GRANT USAGE,SELECT ON SEQUENCE %s TO authenticated',seq_name);
  seq_name := pg_get_serial_sequence('public.cardio_tipo','id');
  EXECUTE format('GRANT USAGE,SELECT ON SEQUENCE %s TO authenticated',seq_name);
  seq_name := pg_get_serial_sequence('public.dia_cardio','id');
  EXECUTE format('GRANT USAGE,SELECT ON SEQUENCE %s TO authenticated',seq_name);
END $$;

CREATE OR REPLACE VIEW public.resumo_mensal
WITH (security_invoker = true)
AS
WITH meses AS (
  SELECT d.id AS dieta_id,d.user_id,d.tipo,d.data_inicio,d.data_fim,
         gs.mes::date AS mes_inicio
  FROM public.dieta d
  CROSS JOIN LATERAL generate_series(
    date_trunc('month',d.data_inicio)::timestamp,
    date_trunc('month',LEAST(COALESCE(d.data_fim,CURRENT_DATE),CURRENT_DATE))::timestamp,
    interval '1 month'
  ) AS gs(mes)
  WHERE d.data_inicio <= CURRENT_DATE
    AND COALESCE(d.data_fim,CURRENT_DATE) >= d.data_inicio
),
cardio_por_dia AS (
  SELECT dc.dia_id,SUM(dc.minutos)::integer AS cardio_minutos,
         SUM(COALESCE(dc.kcal_estimadas,0))::integer AS cardio_kcal,
         COUNT(*)::integer AS cardio_sessoes
  FROM public.dia_cardio dc GROUP BY dc.dia_id
),
dados AS (
  SELECT m.dieta_id,m.user_id,m.tipo,m.data_inicio,m.data_fim,m.mes_inicio,
         d.id AS dia_id,d.data,d.peso_kg,d.kcal_ingeridas,d.meta_kcal,d.passos,
         d.treino_minutos,d.ref_livre,
         COALESCE(c.cardio_minutos,0) AS cardio_minutos,
         COALESCE(c.cardio_kcal,0) AS cardio_kcal,
         COALESCE(c.cardio_sessoes,0) AS cardio_sessoes
  FROM meses m
  LEFT JOIN public.dia d ON d.dieta_id=m.dieta_id
    AND d.data >= m.mes_inicio
    AND d.data < (m.mes_inicio + interval '1 month')::date
  LEFT JOIN cardio_por_dia c ON c.dia_id=d.id
),
estatisticas AS (
  SELECT dieta_id,user_id,tipo,data_inicio,data_fim,mes_inicio,
    COUNT(dia_id)::integer AS dias_registados,
    COUNT(peso_kg)::integer AS dias_com_peso,
    COUNT(kcal_ingeridas)::integer AS dias_com_kcal,
    (ARRAY_AGG(peso_kg ORDER BY data) FILTER (WHERE peso_kg IS NOT NULL))[1] AS peso_inicial,
    (ARRAY_AGG(peso_kg ORDER BY data DESC) FILTER (WHERE peso_kg IS NOT NULL))[1] AS peso_final,
    AVG(peso_kg) AS peso_medio,
    AVG(kcal_ingeridas) AS media_kcal,
    AVG(meta_kcal) AS media_meta_kcal,
    AVG(passos) AS media_passos,
    COUNT(dia_id) FILTER (WHERE treino_minutos > 0)::integer AS dias_com_treino,
    SUM(COALESCE(treino_minutos,0))::integer AS total_treino_minutos,
    SUM(cardio_minutos)::integer AS total_cardio_minutos,
    SUM(cardio_sessoes)::integer AS total_cardio_sessoes,
    SUM(cardio_kcal)::integer AS total_cardio_kcal,
    COUNT(dia_id) FILTER (WHERE ref_livre=true)::integer AS refeicoes_livres
  FROM dados
  GROUP BY dieta_id,user_id,tipo,data_inicio,data_fim,mes_inicio
)
SELECT dieta_id,user_id,tipo,mes_inicio,
  EXTRACT(YEAR FROM mes_inicio)::integer AS ano,
  EXTRACT(MONTH FROM mes_inicio)::integer AS mes,
  data_inicio,data_fim,dias_registados,dias_com_peso,dias_com_kcal,
  peso_inicial,peso_final,peso_medio,
  CASE WHEN peso_inicial IS NOT NULL AND peso_final IS NOT NULL
       THEN peso_final-peso_inicial ELSE NULL END AS variacao_peso_kg,
  media_kcal,media_meta_kcal,media_passos,dias_com_treino,
  total_treino_minutos,total_cardio_minutos,total_cardio_sessoes,
  total_cardio_kcal,refeicoes_livres
FROM estatisticas;

GRANT SELECT ON public.resumo_mensal TO authenticated;

CREATE OR REPLACE FUNCTION public.guardar_dia(
  p_dieta_id bigint,
  p_data date,
  p_peso_kg numeric,
  p_kcal_ingeridas integer,
  p_passos integer,
  p_treino_minutos integer,
  p_ref_livre boolean,
  p_meta_kcal integer,
  p_cardios jsonb
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_dia_id bigint;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Utilizador nao autenticado.'; END IF;
  IF p_cardios IS NULL OR jsonb_typeof(p_cardios) <> 'array' THEN
    RAISE EXCEPTION 'A lista de cardios tem de ser um array JSON.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.dieta d
    WHERE d.id=p_dieta_id AND d.user_id=v_user_id
      AND p_data >= d.data_inicio
      AND (d.data_fim IS NULL OR p_data <= d.data_fim)
  ) THEN
    RAISE EXCEPTION 'Dieta invalida ou data fora do periodo da dieta.';
  END IF;

  INSERT INTO public.dia(user_id,dieta_id,data,peso_kg,kcal_ingeridas,passos,treino_minutos,ref_livre,meta_kcal)
  VALUES(v_user_id,p_dieta_id,p_data,p_peso_kg,p_kcal_ingeridas,p_passos,p_treino_minutos,p_ref_livre,p_meta_kcal)
  ON CONFLICT(user_id,data) DO UPDATE SET
    dieta_id=EXCLUDED.dieta_id,peso_kg=EXCLUDED.peso_kg,
    kcal_ingeridas=EXCLUDED.kcal_ingeridas,passos=EXCLUDED.passos,
    treino_minutos=EXCLUDED.treino_minutos,ref_livre=EXCLUDED.ref_livre,
    meta_kcal=EXCLUDED.meta_kcal
  RETURNING id INTO v_dia_id;

  DELETE FROM public.dia_cardio WHERE dia_id=v_dia_id;

  INSERT INTO public.dia_cardio(dia_id,cardio_tipo_id,minutos,intensidade,kcal_estimadas)
  SELECT v_dia_id,c.cardio_tipo_id,c.minutos,c.intensidade,c.kcal_estimadas
  FROM jsonb_to_recordset(p_cardios) AS c(
    cardio_tipo_id integer,minutos integer,intensidade numeric,kcal_estimadas integer
  );

  RETURN v_dia_id;
END;
$$;

REVOKE ALL ON FUNCTION public.guardar_dia(bigint,date,numeric,integer,integer,integer,boolean,integer,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.guardar_dia(bigint,date,numeric,integer,integer,integer,boolean,integer,jsonb) TO authenticated;

NOTIFY pgrst,'reload schema';
-- FIM DO SCRIPT
