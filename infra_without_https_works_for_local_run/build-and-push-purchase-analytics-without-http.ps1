$ErrorActionPreference = "Stop"

$ImageName = "01yura/spring-digital-library-ui"
$ImageTag  = "with_analytics_and_email_without_https_for_local_run"

Write-Host "Building image $ImageName`:$ImageTag ..."
cd ..
docker build -f infra_without_https_works_for_local_run/Dockerfile -t "$ImageName`:$ImageTag" .

Write-Host "Logging in to Docker Hub..."
# Если уже залогинен в Docker Hub, можно закомментировать следующую строку:
docker login

Write-Host "Pushing image to Docker Hub..."
docker push "$ImageName`:$ImageTag"

Write-Host "Done."

