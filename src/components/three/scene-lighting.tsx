// Студийная 3-точечная схема света: тёплый ключевой свет создаёт блики на
// хроме/стекле, холодный заполняющий свет смягчает тени, контровой свет
// отделяет модель от фона. Ambient/hemisphere приглушены, чтобы не
// "заливать" картинку и не убивать контраст бликов.
//
// Чистый IBL-only (без этих источников) пробовали — с текущей HDRI-панорамой
// без прямого света модель выглядела слишком ровной/серой, а сама панорама
// как видимый фон давала лишний блеск на материалах. Вернули студийный свет.
export default function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.3} />
      <hemisphereLight args={[0xffffff, 0x3a3a3a, 0.38]} />

      <directionalLight position={[6, 10, 6]} intensity={1.6} color="#fff4e0" />
      <directionalLight position={[-6, 4, -3]} intensity={0.5} color="#cfe8ff" />
      <directionalLight position={[0, 3, -8]} intensity={0.8} color="#ffffff" />
    </>
  );
}
