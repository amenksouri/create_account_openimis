from setuptools import setup, find_packages

setup(
    name="openimis-be-ajoutih_registration",
    version="1.0.0",
    license="AGPL-3.0-only",
    description="openIMIS backend module: self-registration requests validated by an administrator",
    packages=find_packages(),
    include_package_data=True,
    install_requires=["django", "graphene-django"],
)
